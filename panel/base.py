#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 inMusic NI GmbH
import re
import shutil
import sys
from pathlib import Path

if len(sys.argv) != 3:
    sys.exit(__doc__)
here, builtin, custom = Path(__file__).resolve().parent, Path(sys.argv[1]), Path(sys.argv[2])

FRAMES, FRAME = 64, 66      # frames of a knob strip, and the size of one frame in pixels
PICTURES = "Maschine/HW/MH1071/Panel/"
PAGES = "Scripts/Maschine/MaschineMH1071/Pages/"
STYLES = "stylesheets/Maschine/HW/MaschineMH1071/"
CONTROLLER = "Scripts/Maschine/MaschineMH1071/MaschineControllerMH1071.lua"
CONTROL_PAGE = "Scripts/Maschine/MaschineMK3/Pages/ControlPageMK3.lua"
PAGE_IDS = ["PAGE_DEMO", "PAGE_TAP_TEMPO", "PAGE_ARPEGGIATOR"]


def source(name):
    return (custom / name if (custom / name).exists() else builtin / name).read_text(encoding="utf-8")


def write(name, text):
    (custom / name).parent.mkdir(parents=True, exist_ok=True)
    (custom / name).write_text(text, encoding="utf-8")


def patch(name, edits):
    text = source(name)
    for old, new in edits:
        if new in text:
            continue
        if text.count(old) != 1:
            sys.exit(f"{name}: expected once: {old!r}")
        text = text.replace(old, new)
    write(name, text)
# ---------------------------------------------------------------------------------------------------------------------
# Controller: register the page

controller = source(CONTROLLER)
found = re.search(r'register\(NI\.HW\.(\w+), MaschineMH1071\.\."PanelPage"', controller)
if found:
    page_id = found.group(1)
else:
    free = [name for name in PAGE_IDS if f"NI.HW.{name}" not in controller]
    if not free:
        sys.exit(f"{CONTROLLER}: the page ids {', '.join(PAGE_IDS)} are all in use")
    page_id = free[0]

REGISTER = '    self.PageManager:register(NI.HW.PAGE_POWER, MaschineMH1071.."PowerPage", "PowerPage", true)\n'
patch(CONTROLLER, [(REGISTER, REGISTER + f"""
    -- PANEL page (PanelPage.lua), on a page id that no page of this controller uses. Guarded: a script error
    -- while the scripts load makes Maschine drop the whole Custom folder.
    if NI.HW.{page_id} then
        local PanelOk, PanelError = pcall(function()
            self.PageManager:register(NI.HW.{page_id}, MaschineMH1071.."PanelPage", "PanelPage", true)
            PanelPage.PageID = NI.HW.{page_id}
        end)
        if not PanelOk then
            print("PanelPage did not load: "..tostring(PanelError))
            self.PageManager.Pages[NI.HW.{page_id}] = nil
        end
    end
""")])

# ---------------------------------------------------------------------------------------------------------------------
# Plug-in page: PANEL on button 4

BUTTON_4 = '''function ControlPageMK3:setupScreenButton4()

    self.Screen.ScreenButton[4]:style("SAVE", "HeadButton")

    local ShiftPressed = self.Controller:getShiftPressed()
    self.Screen.ScreenButton[4]:setVisible(ShiftPressed and MaschineHelper:isShowingPlugins())

    local FocusSlot = NI.DATA.StateHelper.getFocusSlot(App)
    local CanSave = FocusSlot and NI.GUI.ChainFileCommands.canSave(FocusSlot) or false
    self.Screen.ScreenButton[4]:setEnabled(ShiftPressed and CanSave)

    self.Screen.ScreenButton[4]:setSelected(false)

end
'''
patch(CONTROL_PAGE, [(BUTTON_4, '''-- The key of the focus plug-in's panel (PanelPage.lua), or nil: no panel, channel mode, no PANEL page
local function getFocusPanel()

    local Panel = rawget(_G, "PanelPage")
    if not Panel or not MaschineHelper:isShowingPlugins() then
        return nil
    end

    local Ok, Key = pcall(Panel.getFocusPanel)
    return Ok and Key or nil

end

------------------------------------------------------------------------------------------------------------------------

-- Button 4 is SAVE while SHIFT is held, and PANEL without SHIFT for a plug-in that has a panel
function ControlPageMK3:setupScreenButton4()

    local ShiftPressed = self.Controller:getShiftPressed()
    local ShowPanel = not ShiftPressed and getFocusPanel() ~= nil

    self.Screen.ScreenButton[4]:style(ShowPanel and "PANEL" or "SAVE", "HeadButton")

    self.Screen.ScreenButton[4]:setVisible(ShowPanel or (ShiftPressed and MaschineHelper:isShowingPlugins()))

    local FocusSlot = NI.DATA.StateHelper.getFocusSlot(App)
    local CanSave = FocusSlot and NI.GUI.ChainFileCommands.canSave(FocusSlot) or false
    self.Screen.ScreenButton[4]:setEnabled(ShowPanel or (ShiftPressed and CanSave))

    self.Screen.ScreenButton[4]:setSelected(false)

end

------------------------------------------------------------------------------------------------------------------------

-- Button 4 without SHIFT opens the PANEL page. The base class would toggle the snapshot lock with it.
function ControlPageMK3:onScreenButtonDefault(ButtonIdx)

    if ButtonIdx == 4 and getFocusPanel() then
        self:hidePresets()
        PanelPage.open()
        return
    end

    ControlPageStudio.onScreenButtonDefault(self, ButtonIdx)

end
''')])

# ---------------------------------------------------------------------------------------------------------------------
# Skin root: import the stylesheet

IMPORT = '@import url("Maschine/HW/MaschineMH1071/PowerPage.txt");\n'
patch(STYLES + "MaschineMH1071Styles.txt", [
    (IMPORT, IMPORT + '@import url("Maschine/HW/MaschineMH1071/PanelPage.txt");\n')])

