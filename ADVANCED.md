# Advanced installation from source

The tested combination is **NativeOS 2.4.0, Maschine 3.7.3 and standalone Maschine+**. Use Python 3.10 or later on your computer. No Python packages, GitHub login or device shell access are needed.

1. Save your project. Back up your SD card, including any existing Custom Resources and MINI-JV data. Enable **Settings → System → Advanced → Custom Resources** and choose **EXPORT**. Locate `Native Instruments/Maschine Resources/Built-in/3.7.3` on your SD card.
2. [Download the installer](https://github.com/photogeen/creativecave-plugins/archive/refs/heads/main.zip) and the source ZIPs from **Code → Download ZIP** in the desired instrument repositories. Unpack them in one directory and remove the `-main` suffix from each folder name. Open a terminal in that directory.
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


Build release ZIPs from clean sibling repositories with `python3 release/package.py /path/to/Built-in/3.7.3 /path/to/output`. Only the new script lines and their positions are embedded in Setup.html. Keep the unmodified export and the private output of Setup.html outside version control.
