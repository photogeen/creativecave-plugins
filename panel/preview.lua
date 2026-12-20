-- Product artwork for Model-72 on the Maschine+ SD card.
local PreviewRoot = "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Model72/"
local function isModel72(Name)
    if type(Name) ~= "string" then return false end
    for Part in Name:gmatch("[^|]+") do
        if Part:lower():gsub("[%s%-_]", "") == "model72" then return true end
    end
    return false
end

function ResourceHelper.model72Preview(Name, Kind)
    if Kind == "MST_plugin" or Kind == "MST_artwork" then Kind = Kind.."_v2" end
    if type(Name) == "string" then
        for Part in Name:gmatch("[^|]+") do
            if Part:lower():gsub("[%s%-_]", "") == "dfifty" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/DFifty/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "soniqts12" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/SoniqTS12/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "mone" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/MOne/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "oxzygen" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/OxZygen/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "dexed" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Dexed/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "nodalred2x" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/NodalRed2x/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "chipcore" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/ChipCore/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "profit5" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Profit5/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "ju08" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Ju08/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "ms20xxl" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/MS20XXL/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "sq80" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/SQ80/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "profit08" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Profit08/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "jupe6" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Jupe6/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "soho101" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/Soho101/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "obxd" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/OBXd/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "jn106" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/JN106/"..Kind..".png"
            end
            if Part:lower():gsub("[%s%-_]", "") == "minijv" then
                return "/run/media/mmcblk0p1/Native Instruments/Maschine Resources/Custom/3.7.3/pictures/Maschine/HW/MH1071/MiniJV/"..Kind..".png"
            end
        end
    end
    if isModel72(Name) then return PreviewRoot..Kind..".png" end
end

