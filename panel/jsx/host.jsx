// Loaded by the panel into Photoshop / Illustrator. install.ps1 copies GridMaker.jsx and
// EffectPresets.jsx next to this file.
var GM_NO_UI = true, EP_NO_UI = true;
$.evalFile(new File(File($.fileName).parent + '/GridMaker.jsx'));
$.evalFile(new File(File($.fileName).parent + '/EffectPresets.jsx'));
GM_NO_UI = undefined; EP_NO_UI = undefined;   // Photoshop shares this engine with File > Scripts: let the dialogs open there
