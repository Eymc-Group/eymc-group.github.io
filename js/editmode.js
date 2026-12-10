// ✏️ Edit mode: per-visitor restyle/move/hide of page elements (saved in localStorage)
(function () {
    if (window.top !== window) return;
    var KEY = "ws-edit:" + location.pathname.replace(/index\.html$/, "");
    var data = {}, on = false, sel = null, drag = null;
    try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    function save() { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }

    var SHAPES = { square: "0", rounded: "14px", pill: "999px", circle: "50%" };
    function apply() {
        Object.keys(data).forEach(function (k) {
            var el; try { el = document.querySelector(k); } catch (e) {}
            if (!el) return;
            var d = data[k], s = el.style;
            if (d.shape) s.setProperty("border-radius", SHAPES[d.shape], "important");
            if (d.color) s.setProperty("background", d.color, "important");
            if (d.x || d.y) s.setProperty("translate", d.x + "px " + d.y + "px");
            if (d.hidden) s.setProperty("display", "none", "important");
        });
    }
    function path(el) {
        var parts = [];
        while (el && el !== document.body) {
            if (el.id) { parts.unshift("#" + CSS.escape(el.id)); return parts.join(">"); }
            var i = 1, p = el;
            while ((p = p.previousElementSibling)) i++;
            parts.unshift(el.tagName.toLowerCase() + ":nth-child(" + i + ")");
            el = el.parentElement;
        }
        return "body>" + parts.join(">");
    }
    function rec() { var k = path(sel); return data[k] || (data[k] = {}); }
    function pick(t) {
        if (t === document.body || t === document.documentElement || t.closest("#wsEditBtn,#wsEditBar")) return null;
        return t.closest("button,a,.gameCard") || t;
    }
    function select(el) {
        if (sel) sel.style.outline = "";
        sel = el;
        if (sel) sel.style.outline = "2px dashed #facc15";
    }

    var css = document.createElement("style");
    css.textContent = "#wsEditBtn,#wsEditBar{position:fixed;z-index:2147483647;font:13px system-ui,sans-serif;color:#fff}" +
        "#wsEditBtn{top:10px;right:10px}#wsEditBar{bottom:12px;left:50%;transform:translateX(-50%);display:none;gap:6px;align-items:center;flex-wrap:wrap;justify-content:center;width:max-content;max-width:95vw;background:#1e1b2e;padding:8px;border-radius:12px}" +
        "#wsEditBtn,#wsEditBar button,#wsEditBar select{border:0;border-radius:8px;padding:8px 12px;background:#6b21a8;color:#fff;cursor:pointer}" +
        ".ws-editing *{cursor:move!important;touch-action:none}";
    document.head.appendChild(css);

    var btn = document.createElement("button");
    btn.id = "wsEditBtn"; btn.type = "button"; btn.textContent = "✏️ Edit";
    var bar = document.createElement("div");
    bar.id = "wsEditBar";
    bar.innerHTML = '<span>Tap or drag anything</span><select aria-label="Shape"><option value="">Shape</option>' +
        Object.keys(SHAPES).map(function (s) { return "<option>" + s + "</option>"; }).join("") +
        '</select><input type="color" aria-label="Color" value="#6b21a8"><button type="button" data-a="del">🗑️ Delete</button><button type="button" data-a="reset">↺ Reset</button>';
    document.body.appendChild(btn);
    document.body.appendChild(bar);

    // sit top-right, sliding left past anything already there
    function place() {
        var right = 10;
        for (var n = 0; n < 8; n++) {
            btn.style.right = right + "px";
            var r = btn.getBoundingClientRect(), hit = null;
            [[r.left + 2, r.top + 2], [r.right - 2, r.top + 2], [r.left + 2, r.bottom - 2], [r.right - 2, r.bottom - 2]].forEach(function (p) {
                document.elementsFromPoint(p[0], p[1]).forEach(function (e) {
                    var c = e.closest("button,a,input,select");
                    if (c && c !== btn) hit = c;
                });
            });
            if (!hit) return;
            right = Math.ceil(window.innerWidth - hit.getBoundingClientRect().left) + 8;
        }
    }

    btn.onclick = function () {
        on = !on;
        btn.textContent = on ? "✔️ Done" : "✏️ Edit";
        bar.style.display = on ? "flex" : "none";
        document.body.classList.toggle("ws-editing", on);
        if (!on) select(null);
    };
    bar.querySelector("select").onchange = function () {
        if (sel && this.value) { rec().shape = this.value; save(); apply(); }
        this.value = "";
    };
    bar.querySelector("input").oninput = function () {
        if (sel) { rec().color = this.value; save(); apply(); }
    };
    bar.onclick = function (e) {
        var a = e.target.dataset.a;
        if (a === "del" && sel) { rec().hidden = true; save(); apply(); select(null); }
        if (a === "reset") { try { localStorage.removeItem(KEY); } catch (x) {} location.reload(); }
    };

    // while editing, page clicks select instead of activating
    ["click", "dblclick", "mousedown", "mouseup", "touchend"].forEach(function (type) {
        window.addEventListener(type, function (e) {
            if (!on || !pick(e.target)) return;
            e.stopPropagation();
            if (type !== "touchend") e.preventDefault();
        }, true);
    });
    window.addEventListener("pointerdown", function (e) {
        var el = on && pick(e.target);
        if (!el) return;
        e.preventDefault(); e.stopPropagation();
        select(el);
        var d = data[path(el)] || {};
        drag = { sx: e.clientX, sy: e.clientY, x: d.x || 0, y: d.y || 0 };
    }, true);
    window.addEventListener("pointermove", function (e) {
        if (!drag || !sel) return;
        var dx = e.clientX - drag.sx, dy = e.clientY - drag.sy;
        if (!drag.moved && Math.abs(dx) + Math.abs(dy) < 5) return;
        drag.moved = true;
        var d = rec(); d.x = drag.x + dx; d.y = drag.y + dy; apply();
    }, true);
    ["pointerup", "pointercancel"].forEach(function (t) {
        window.addEventListener(t, function () { if (drag && drag.moved) save(); drag = null; }, true);
    });

    apply(); place();
    window.addEventListener("load", function () { apply(); place(); });
    window.addEventListener("resize", place);
    // re-apply to content that scripts render later
    var t;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(apply, 150); })
        .observe(document.body, { childList: true, subtree: true });
})();
