## Installation

The tested combination is **NativeOS 2.4.0, Maschine 3.7.3 and standalone Maschine+**. Use Python 3.10 or later on your computer. No Python packages, GitHub login or device shell access are needed.

1. Save your project. Back up your SD card, including any existing Custom Resources and MINI-JV data. Enable **Settings → System → Advanced → Custom Resources** and choose **EXPORT**. Locate `Native Instruments/Maschine Resources/Built-in/3.7.3` on your SD card.
2. [Download the installer](https://github.com/photogeen/creativecave-plugins/archive/refs/heads/main.zip) and the desired instrument ZIPs above. Unpack them in one directory and remove the `-main` suffix from each folder name. Open a terminal in that directory.
3. Replace the example paths below with your own. This example installs both instruments that work without external ROMs.

```sh
python3 creativecave-plugins/install.py "/path/to/Built-in/3.7.3" SD-ready maschine-vst-model-72 maschine-vst-jn-106
```

For all three, supply your own [MINI-JV ROM set](https://github.com/photogeen/maschine-vst-mini-jv#roms-and-banks). You can leave out any unwanted instrument folder.

```sh
python3 creativecave-plugins/install.py "/path/to/Built-in/3.7.3" SD-all maschine-vst-model-72 maschine-vst-jn-106 maschine-vst-mini-jv --roms "/path/to/your/roms"
```

4. Use a fresh output folder outside all repositories. The installer checks the VST3 and panel image hashes, then builds a single shared overlay from your export. It does not modify the export. **Include every CreativeCave instrument you want to keep on each run.** If another overlay edits the same files, merge those changes manually before copying. Keep generated files private. They contain NI resources and may contain your ROMs and patch index.
5. With Maschine+ powered off, merge the contents of the new folder into the SD card root. Keep unrelated files. On macOS, use Finder’s **Merge** option instead of replacing the Native Instruments folder. Eject safely and boot.
6. In **Settings → System → Advanced**, enable **Custom VSTs**, press **RESCAN**, then enable **Custom Resources** and press **RELOAD**. In the first plug-in slot of a Sound select **Instrument → VST3 → CreativeCave**. Turn on Keyboard mode to play. Press button 4 for **PANEL**, turn the eight encoders and press button 1 to return.
7. If an earlier version still appears as Custom, save your work, restart Maschine+ and rescan. To roll back, restore your backup and rescan. The vendor change keeps the plug-in IDs.

### What gets installed

- `Native Instruments/VST` contains the Linux x86-64 VST3 bundles.
- `Native Instruments/Maschine Resources/Custom/3.7.3` holds the shared scripts, styles and images.
- `Native Instruments/MINI-JV/jv880-roms/roms` is created only for MINI-JV.

### Credits and reuse

Thank you to [sd88me](https://github.com/sd88me) and the original synth developers linked above. Each instrument has its own licence. MINI-JV is non-commercial only. The gallery shows rendered Maschine+ panels and the images retain their respective project terms. The installer and panel integration adapt the inMusic NI Lab example under the [MIT notice](panel/LICENSE.txt). NI host files must come from your own export. This independent project is unaffiliated with the manufacturers.

### Adding instruments

Create a separate `maschine-vst-<name>` repository. Include the upstream licence, source revision, credits, build scripts, SD bundle, panel images and a rendered view of the port. Extend the shared panel routing and installer, add a record to `instruments.json`, place the preview in `images` and run `python3 generate.py`. Test a single installation and a combined one before publishing.
