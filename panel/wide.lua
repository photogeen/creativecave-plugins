-- Full display photographs for the custom instruments only.
-- Leave room for the NI preset list whenever it is open.
local InstrumentFolders = {model72="Model72", minijv="MiniJV", jn106="JN106", obxd="OBXd", soho101="Soho101", dexed="Dexed", oxzygen="OxZygen", dfifty="DFifty", soniqts12="SoniqTS12", mone="MOne", nodalred2x="NodalRed2x", jupe6="Jupe6"}
local InstrumentRoot = "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/"
function ControlPageMK3:getFocusPluginLogoAndColor()
    local Logo, Color, Name = ControlPageStudio.getFocusPluginLogoAndColor(self)
    local Folder = InstrumentFolders[getFocusPanel()]
    if Folder and not self.PresetList:isVisible() then
        local Wide = NI.UTILS.PictureManager.getPictureOrLoadFromDisk(InstrumentRoot..Folder.."/MST_wide_v3.png", false)
        if Wide then Logo = Wide end
    end
    return Logo, Color, Name
end
