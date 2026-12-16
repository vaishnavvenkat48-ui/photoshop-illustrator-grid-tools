/*  EffectPresets.jsx  -  save the effects of one layer/object as a named preset and put
    the same look on any number of other layers/objects.
    Photoshop: uses Layer Style presets (shared by all documents, shown in the Styles panel).
    Illustrator: uses the document's Graphic Styles (Save Graphic Style Library to share).   */

var EP = {};

/* ---------- Photoshop: layer style presets ---------- */

EP.ps = {
    c: function (s) { return charIDToTypeID(s); },
    target: function () {
        var r = new ActionReference(); r.putEnumerated(EP.ps.c('Lyr '), EP.ps.c('Ordn'), EP.ps.c('Trgt')); return r;
    },
    names: function () {
        var c = EP.ps.c, r = new ActionReference(), out = [], i, j, n;
        r.putEnumerated(c('capp'), c('Ordn'), c('Trgt'));   // getting the property alone fails in PS 2023
        var l = executeActionGet(r).getList(stringIDToTypeID('presetManager'));
        for (i = 0; i < l.count; i++) if (l.getObjectType(i) == c('StyC')) {
            n = l.getObjectValue(i).getList(c('Nm  '));
            for (j = 0; j < n.count; j++) out.push(n.getString(j));
        }
        return out;
    },
    needDoc: function () { if (!app.documents.length) throw new Error('Open a document first.'); },
    save: function (name) {
        EP.ps.needDoc();
        var c = EP.ps.c, d = new ActionDescriptor(), r = new ActionReference();
        r.putClass(c('Styl')); d.putReference(c('null'), r);
        d.putString(c('Nm  '), name);
        d.putReference(c('Usng'), EP.ps.target());
        d.putBoolean(stringIDToTypeID('blendOptions'), true);
        d.putBoolean(stringIDToTypeID('layerEffects'), true);
        executeAction(c('Mk  '), d, DialogModes.NO);
    },
    apply: function (name) {   // applies to every selected layer
        EP.ps.needDoc();
        var c = EP.ps.c, d = new ActionDescriptor(), r = new ActionReference();
        r.putName(c('Styl'), name); d.putReference(c('null'), r);
        d.putReference(c('T   '), EP.ps.target());
        executeAction(c('ASty'), d, DialogModes.NO);
    },
    remove: function (name) {
        var c = EP.ps.c, d = new ActionDescriptor(), r = new ActionReference();
        r.putName(c('Styl'), name); d.putReference(c('null'), r);
        executeAction(c('Dlt '), d, DialogModes.NO);
    }
};

/* ---------- Illustrator: graphic styles ---------- */

EP.ai = {
    doc: function () { if (!app.documents.length) throw new Error('Open a document first.'); return app.activeDocument; },
    names: function () {
        if (!app.documents.length) return [];
        var g = app.activeDocument.graphicStyles, out = [], i;
        for (i = 0; i < g.length; i++) out.push(g[i].name);
        return out;
    },
    sel: function () {
        var s = EP.ai.doc().selection;
        if (!s || !s.length) throw new Error('Select some objects first.');
        return s;
    },
    save: function (name) {
        var doc = EP.ai.doc(), n = doc.graphicStyles.length;
        if (EP.ai.sel().length != 1) throw new Error('Select exactly one object whose look you want to save.');
        var lvl = app.userInteractionLevel;
        app.userInteractionLevel = UserInteractionLevel.DONTDISPLAYALERTS;   // skip the "Style Name" prompt where possible
        try { app.executeMenuCommand('Adobe New Style Shortcut'); }        // = New button in the Graphic Styles panel
        finally { app.userInteractionLevel = lvl; }
        if (doc.graphicStyles.length != n + 1) throw new Error('Illustrator did not create the style.');
        doc.graphicStyles[doc.graphicStyles.length - 1].name = name;
    },
    apply: function (name, addOnTop) {
        var st = EP.ai.doc().graphicStyles.getByName(name), s = EP.ai.sel(), i;
        for (i = 0; i < s.length; i++) addOnTop ? st.mergedApplyTo(s[i]) : st.applyTo(s[i]);
    },
    remove: function (name) { EP.ai.doc().graphicStyles.getByName(name).remove(); }
};

// App-independent entry points (used by the GridMaker panel).
EP.impl = function () { return /photoshop/i.test(app.name) ? EP.ps : EP.ai; };
EP.names = function () { return EP.impl().names(); };
EP.save = function (n) { EP.impl().save(n); };
EP.apply = function (n, add) { EP.impl().apply(n, add); };
EP.remove = function (n) { EP.impl().remove(n); };

/* ---------- dialog ---------- */

EP.ui = function () {
    var isPS = /photoshop/i.test(app.name), A = isPS ? EP.ps : EP.ai, action = null;
    var w = new Window('dialog', 'Effect Presets - ' + (isPS ? 'Photoshop' : 'Illustrator'));
    w.alignChildren = 'fill';
    w.add('statictext', undefined, isPS
        ? '1) Select a layer that has the effects  2) Save  3) Select other layers  4) Apply'
        : '1) Select an object that has the look  2) Save  3) Select other objects  4) Apply');
    var list = w.add('listbox', [0, 0, 380, 240], A.names());
    if (list.items.length) list.selection = list.items.length - 1;
    var add = isPS ? null : w.add('checkbox', undefined, 'Add on top of the existing look (instead of replacing it)');
    var g = w.add('group');
    function btn(label, fn) { g.add('button', undefined, label).onClick = fn; }
    function picked() {
        if (!list.selection) { alert('Pick a preset in the list.'); return null; }
        return list.selection.text;
    }
    btn('Save selection as preset...', function () {
        var n = prompt('Preset name:', 'My effect');
        if (n) { action = ['save', n]; w.close(); }
    });
    btn('Apply to selection', function () { var n = picked(); if (n) { action = ['apply', n]; w.close(); } });
    btn('Delete', function () {
        var n = picked();
        if (n && confirm('Delete the preset "' + n + '"?')) { action = ['remove', n]; w.close(); }
    });
    w.add('button', undefined, 'Close', { name: 'cancel' });
    w.show();

    if (!action) return;
    try {
        if (action[0] == 'apply') A.apply(action[1], add && add.value);
        else A[action[0]](action[1]);
    } catch (e) { alert('Effect Presets: ' + e.message); }
};

if (typeof EP_NO_UI == 'undefined' && typeof app != 'undefined') EP.ui();
