## Installation

**Maschine+ · NativeOS 2.4 · Maschine 3.7.3**

### Install with Chrome

[Open the web installer](https://photogeen.github.io/creativecave-plugins/installer/) on your computer. The installer uses German or English and lets you switch languages.

1. Save your project and back up your SD card. For interactive panels, choose **Settings → System → Advanced → Custom Resources → EXPORT** once on Maschine+. Skip this step if you only want the standard controls.
2. Connect the SD card to the computer. Choose **Native Instruments** on the card and allow Chrome to edit this folder. Select instruments. **All without ROMs** selects all instruments that work without extra files.
3. For MINI-JV, NODALRED2X, M-ONE, D-FIFTY or soniq-TS12, follow **Add required files** under each selected instrument. The checklist shows the destination, file names, sizes and which files are already on your card. Add your own files or ZIPs in the matching box. Files are checked locally. Missing or invalid requirements block the entire selection until corrected or deselected. ZIP mode requires all files because the installer cannot read your card. Choose **Install on SD card** and wait for verification.
4. Safely eject the card, insert it into Maschine+ and restart. Enable **Custom VSTs → RESCAN** and, if selected, **Custom Resources → RELOAD**. In the first Sound slot choose **Instrument → VST3 → CreativeCave**. Button 4 opens PANEL.

### PANEL 1.0.8 · 4D encoder

PANEL 1.0.8 adds CHIPCORE. PATCH and PRESET respond immediately across all 18 instruments. All twelve instruments with BANK use the same adaptive control. MINI-JV skips cards that are not installed. The BANK knob and 4D encoder use the same bank positions.

Open **PANEL** with button 4 and go to the first parameter page. Press the 4D encoder **left for BANK** or **right for PATCH/PRESET**. A green bar under the selected control shows what turning the wheel will change. Each click moves one entry, even with SHIFT held. Instruments with a single selector start on PRESET. Turn the corresponding touch encoder to browse directly. Hold SHIFT for finer control on the touch encoders.

**Already installed?** Save your project and back up your card. If the installer detects an older shared PANEL, leave **Interactive PANEL** enabled with no instruments selected and choose **Update PANEL only**. This requires the 3.7.3 export. Alternatively, use the [shared PANEL ZIP](https://github.com/photogeen/creativecave-plugins/releases/download/panel-1.0.8/CreativeCave-PANEL.zip) below. Run **Custom Resources → RELOAD** on Maschine+. One update covers every instrument. Use the latest shared Setup.html if an older instrument ZIP includes a previous version.

### Check the SD card for updates

Connecting a card scans the CreativeCave instruments in this catalog and the shared PANEL. Use **Rescan SD card** after changing files. ZIP mode has no access to the card.

- **Update available** shows the installed and available versions. Choose **Select update** on one instrument or **Select all updates**, review the selection and press **Update selection**. Selecting updates alone writes nothing.
- **Up to date** means the installed build matches the current release. Where two releases shipped identical files, both version labels appear together. The shared PANEL is checked separately.
- **Custom or unknown build** means the files do not match a known release. Any version shown comes from the embedded VST3 label or matching binary. These builds are excluded from bulk updates. Replacing one requires explicit confirmation. Recognizably newer versions are protected against downgrades.

The installer checks required ROMs before installing updates and rescans the card after writing. Selecting an installed instrument checks and repairs its files. **Uninstall** removes matching files for the current version and keeps shared controls, ROMs and additional presets. Files being replaced or removed are backed up in `Native Instruments/CreativeCave Backups`. Keep backups private. If necessary, unzip the backup and merge its Native Instruments folder onto the card. Check other custom overlays before updating PANEL.

If Chrome cannot write to your card, choose **Create ZIP instead**. Select the exported Built-in/3.7.3 folder for PANEL, then merge the generated ZIP as below. Keep generated ZIPs private. The installer retrieves public packages from this site and processes personal files locally. Source and licence links are provided for each instrument.

### Manual installation

1. Download the **MaschinePlus.zip** asset from Releases and unzip it on your computer. Save your project and back up your SD card.
2. Merge the included **Native Instruments** folder into the SD card root. On macOS, use **Merge** or copy the contents into the matching folders. Never replace the entire existing folder.
3. On Maschine+, enable **Settings → System → Advanced → Custom VSTs → RESCAN**. In the first Sound slot choose **Instrument → VST3 → CreativeCave**.

**SQ80** starts with six programs and synthesized waves. For the original waves, add your own SQ80 archive with the OS low ROM and chips 2202–2205 in Chrome. For 80 programs add the VSD-2 disk dump or both banks. [SQ80 file guide](https://github.com/photogeen/maschine-vst-sq80#optional-sq-80-files)

**Profit-08** starts with 16 sounds. Add the [Sequential Prophet ’08 factory ZIP](https://sequential.com/support/download/prophet-08-sounds/) in Chrome to load 256 programs. Restart after changing banks. [Profit-08 file guide](https://github.com/photogeen/maschine-vst-profit-08#optional-prophet-08-factory-sounds)

**soniq-TS12** requires two TS-12 OS 3.10 ROMs and the four wave ROMs. Chrome recognizes the six files by checksum. Update PANEL for the FX page. New instances start in ECO. Saved instances may retain two pages and the original effects. If FX is missing or does not open, load soniq-TS12 from the instrument list in a new empty Sound slot. [ROM list and controls](https://github.com/photogeen/maschine-vst-soniq-ts12#installation)

**D-FIFTY** requires your IC30 and IC29 PCM dumps and a D-50 bank. Download the [64 factory patches from Roland](https://www.roland.com/us/support/by_product/all/general_apps_tools/24899a73-2733-4079-b91b-6f1015249f8b/). Add the ZIP directly in Chrome or extract D50_ORIG.MID for manual installation. [D-FIFTY file guide](https://github.com/photogeen/maschine-vst-d-fifty#personal-sound-library)

**M-ONE** requires your own Rev 19 OS pair, PCM and coefficient ROMs and an M1 ALL DATA dump. The optional Plus+1 files go in a separate folder. [M-ONE setup and filenames](https://github.com/photogeen/maschine-vst-m-one#install).

**OxZygen** includes 400 presets and the full CC0 sample library. Copy its complete VST3 bundle and allow a few seconds for samples to load.

**DEXED** includes 33 cartridges and uses no firmware. Add standard DX7 32-voice .syx cartridges in `Native Instruments/VST/DEXED.vst3/Contents/Resources/carts/`. Save and restart after changing files. [Read the DEXED guide](https://github.com/photogeen/maschine-vst-dexed#cartridges).

**NODALRED2X is an experimental build.** Copy one private 512 KiB Nord Lead 2X flash dump into `Native Instruments/VST/NODALRED2X.vst3/Contents/Resources/roms/`. See the [firmware guide](https://github.com/photogeen/maschine-vst-nodalred2x#installation) and [Nord Lead 2 factory bank import instructions](https://github.com/photogeen/maschine-vst-nodalred2x#import-nord-lead-2-programs). Use the latest shared PANEL Setup.html once for dynamic BANK and PRESET lists on PLAY. [Naming rules and custom labels](https://github.com/photogeen/maschine-vst-nodalred2x#how-names-work) cover embedded names, companion text files, factory matches and generated descriptions. Restart after changing banks.

**MINI-JV requires your own [JV-880 v1.0.0 ROMs](https://github.com/photogeen/maschine-vst-mini-jv#roms-and-banks).** If your SD card already has the CreativeCave ROMs and index, keep them. Otherwise open the MINI-JV 0.3.2 `Setup.html` and select your five base files and any SR-JV80 cards you own (01–19). RD-500 is optional and needs both files. Back up and move the old ROM folder off the SD card before changing sets. You can do this together with panel setup below. For standard controls alone, leave the export field empty. Save and unpack the generated ZIP and merge its **Native Instruments** folder onto the card.

### Interactive PANEL · once for all instruments

Download the [shared PANEL ZIP](https://github.com/photogeen/creativecave-plugins/releases/download/panel-1.0.8/CreativeCave-PANEL.zip), unzip it and run **Setup.html** once, even if you have an earlier panel. This setup supports all instruments. Keep it when adding older instruments. The VST3 works with standard Maschine controls without a resource export.

1. Choose **Custom Resources → EXPORT** and open `Setup.html` from the shared PANEL ZIP on your computer. It works offline in a current desktop browser. No terminal or Python is required.
2. Select the SD card’s `Native Instruments/Maschine Resources/Built-in/3.7.3` folder. For MINI-JV, also select your own ROMs or your existing `catalog.tsv` to preserve the patch list.
3. Click **Prepare SD files → Save ZIP**. Unpack the private ZIP, merge its **Native Instruments** folder onto the card and enable **Custom Resources → RELOAD**. Button 4 opens **PANEL**. Button 1 returns.

Setup uses your local copy of five NI host files to add the PANEL button and browser graphics. The [NI example licence](https://github.com/photogeen/creativecave-plugins/blob/main/panel/LICENSE.txt) excludes host files from the MIT grant. Keep generated files private. If another custom overlay changes these files, back it up and merge the changes manually.

[Advanced installation from source](https://github.com/photogeen/creativecave-plugins/blob/main/ADVANCED.md)

### What gets installed

- `Native Instruments/VST` contains the Linux x86-64 VST3 bundles.
- `Native Instruments/Maschine Resources/Custom/3.7.3` holds the shared scripts, styles and images.
- `Native Instruments/MINI-JV/jv880-roms/roms` is created only for MINI-JV.

### Credits and reuse

Thank you to [rommix0](https://github.com/rommix0), [Michi71](https://github.com/Michi71), [sd88me](https://github.com/sd88me), [saustin2010](https://github.com/saustin2010), [3dthc](https://github.com/3dthc/OxZygen), [Fullban](https://github.com/fullbann), [GreasyCratez](https://github.com/GreasyCratez) and the original synth developers linked above. Each instrument has its own licence. MINI-JV is non-commercial only. The gallery shows rendered Maschine+ panels and the images retain their respective project terms. The installer and panel integration adapt the inMusic NI Lab example under the [MIT notice](panel/LICENSE.txt). NI host files must come from your own export. This independent project is unaffiliated with the manufacturers.

### Adding instruments

Create a separate `maschine-vst-<name>` repository. Include the upstream licence, source revision, credits, build scripts, SD bundle, panel images and a rendered view of the port. Extend the shared panel routing and installer, add a record to `instruments.json`, place the panel in `images/<name>.png` and the right-display artwork in `images/instruments/<name>.png` and run `python3 generate.py`. Test a single installation and a combined one before publishing. For each release, update the individual repository, publish the SD ZIP, rebuild the Chrome installer with `release/web.py`, run `release/check_web.py` and publish the gallery and installer together. Verify the live download and install links.
