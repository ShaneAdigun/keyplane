Keyplane 1.1 for Windows 10 and 11
=============================

Open Keyplane.html in a current desktop version of Chrome or Edge. Download
or extract the file first. It runs locally with no driver or installation.
A browser preview inside another app may block USB access.

For Melody96 RGB, use Connect keyboard, select Melody96 RGB and choose
Read layers. The layout is built in. The separate JSON is only for the
Import definition option in the original editor, which shows a matrix.
Check the USB ID before importing. That file is for 45D4:6060 only.

After connecting, select the layer marked Fn if shown. Click the physical
key you want to change. For example, to mute with Fn + F1, choose the Fn
layer and click F1. Select Mute audio, then Review change. Keep your backup
before confirming Write key. Use Layer 0 for ordinary F1 on most boards.

Plug the keyboard into a USB data port and close other keyboard utilities.
Choose Connect keyboard. Confirm that the detected model matches before
selecting Read layers. Until your keyboard is read, Onboard layers shows
a labeled sample that cannot change your hardware.

If your keyboard is missing, click Identify device. Choose Show USB devices
and select the keyboard. If that also fails, follow the Windows instructions
in the dialog. The VID and PID identify the USB vendor and product. You can
share those two values without sharing a device serial number.

Key tester works independently of USB permissions. Click the on-screen key
you want to test, then hold Fn and press that physical key. Repeat as needed
and choose Save chart. A shortcut can still act on Windows. The browser may
never see some combinations, including controls for the keyboard's own lights.

Editing
-------
Check the physical layout carefully. A marker like Fn 1 on a key means that
holding it activates layer 1. On keyboards with an OS switch, Windows mode
may start on layer 2 or another layer. Small legends on higher layers show
layer 0 for reference. A triangle falls through to a lower active layer.
A dash indicates a disabled key. The matrix shows all electrical slots in
zero-based row and column order. Skip positions you cannot identify.

Keep a backup before writing. Choose a layer, select a position, choose its
new binding and review it. Each confirmed change writes one key. Keep the
USB cable connected. Undo is available for edits from this session. Opening
a matching backup compares the selected key and preselects a supported
saved value for review. It does not immediately modify the device. Unknown
and custom codes may only be recoverable via Undo during the same session.
Backups contain the keymap, excluding macro text and lighting settings.

Compatibility
-------------
The onboard editor implements the VIA dynamic keymap protocol over a 32-byte
raw HID interface. It accepts protocol versions 9 through 13 and checks
that individual key reads agree with the downloaded keymap. A matching
USB ID alone does not guarantee support. Boards with private protocols or
fixed firmware need separate investigation. This tool does not flash
firmware, remap Windows, or unlock protected settings.

The editor uses default keyboard positions. Optional layouts, non-US
legends and manufacturer-specific actions can differ. Some boards have
only a matrix view. If the model is missing from the bundled catalog but
reports the expected interface, you can load its exact VIA definition JSON
to use matrix view. Never substitute a different model.

Privacy
-------
The page contains its own scripts and data. It has no network endpoints.
It only observes browser key events while the tester is focused. It keeps
the most recent signal and chart entries in memory. Downloaded charts and
keymap backups are local files. Close the tab to end the session.

Testing
-------
Checked in Chromium on Linux with simulated USB responses. Physical
keyboard compatibility and Windows USB access still need hardware testing.
