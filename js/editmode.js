// ✏️ Edit mode: per-visitor restyle/move/hide of page elements (saved in localStorage)
(function () {
    if (window.top !== window) return;
    var src = document.currentScript.src;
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
            if (d.x || d.y) move(el, d);
            if (d.hidden) s.setProperty("display", "none", "important");
        });
    }
    function move(el, d) {
        var c = getComputedStyle(el), s = el.style;
        if (c.display === "inline") s.display = "inline-block";
        if (c.position === "static") s.position = "relative";
        s.zIndex = "1000";
        s.transition = "none"; // so the position can be measured right away
        s.translate = d.x + "px " + d.y + "px";
        // pull back anything that would land off screen (e.g. saved on a wider window)
        var r = el.getBoundingClientRect();
        if (!r.width) return;
        var w = document.documentElement.clientWidth, top = r.top + window.scrollY;
        var fx = r.right > w ? w - r.right : 0;
        if (r.left + fx < 0) fx = -r.left;
        var fy = top < 0 ? -top : 0;
        if (fx || fy) s.translate = (d.x + fx) + "px " + (d.y + fy) + "px";
    }
    // the color you actually see on an element, as #rrggbb
    function colorOf(el) {
        for (; el; el = el.parentElement) {
            var c = getComputedStyle(el);
            var found = (c.backgroundImage.match(/rgba?\([^)]+\)/g) || []).concat(c.backgroundColor);
            for (var i = 0; i < found.length; i++) {
                var n = found[i].match(/[\d.]+/g);
                if (n && (n[3] === undefined || +n[3] > 0.2)) {
                    return "#" + n.slice(0, 3).map(function (v) { return (+v | 256).toString(16).slice(1); }).join("");
                }
            }
        }
        return "#000000";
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
        if (sel) {
            sel.style.outline = "2px dashed #facc15";
            bar.querySelector("input").value = (data[path(sel)] || {}).color || colorOf(sel);
            bar.querySelector("select").value = (data[path(sel)] || {}).shape || "";
        }
        bar.classList.toggle("ws-none", !sel);
        bar.querySelector("span").textContent = sel ? "Selected" : "Tap or drag anything";
    }

    var css = document.createElement("style");
    css.textContent = '@font-face{font-family:wsPusab;src:url("' + new URL("../fonts/pusab.otf", src) + '");font-display:swap}' +
        "#wsEditBtn,#wsEditBar{position:fixed;z-index:2147483647;box-sizing:border-box;font:13px wsPusab,system-ui,sans-serif;color:#fff;letter-spacing:.3px}" +
        "#wsEditBtn{top:10px;right:10px}" +
        "#wsEditBar{bottom:12px;left:50%;transform:translateX(-50%);display:none;gap:8px;align-items:center;flex-wrap:wrap;justify-content:center;width:max-content;max-width:95vw;background:var(--ws-panel,#1e1b2e);border:1px solid var(--ws-c2,#a855f7);box-shadow:0 8px 30px #0008;padding:10px;border-radius:16px}" +
        "#wsEditBtn,#wsEditBar button,#wsEditBar select{height:36px;margin:0;width:auto;border:1px solid #ffffff33;border-radius:999px;padding:0 14px;font:inherit;background:linear-gradient(135deg,var(--ws-c1,#6b21a8),var(--ws-c2,#a855f7));color:#fff;text-shadow:0 1px 2px #0009;box-shadow:0 2px 10px #0006;cursor:pointer}" +
        "#wsEditBtn:hover,#wsEditBar button:hover{filter:brightness(1.15)}" +
        "#wsEditBar select option{background:#1e1b2e}" +
        "#wsEditBar input{width:36px;height:36px;margin:0;padding:2px;border:1px solid #ffffff55;border-radius:50%;background:none;cursor:pointer}" +
        "#wsEditBar input::-webkit-color-swatch-wrapper{padding:0}#wsEditBar input::-webkit-color-swatch{border:0;border-radius:50%}" +
        "#wsEditBar.ws-none select,#wsEditBar.ws-none input,#wsEditBar.ws-none [data-a=del]{opacity:.4;pointer-events:none}" +
        ".ws-editing :not(#wsEditBar,#wsEditBar *,#wsEditBtn){cursor:move!important;touch-action:none}";
    document.head.appendChild(css);

    var btn = document.createElement("button");
    btn.id = "wsEditBtn"; btn.type = "button"; btn.textContent = "✏️ Edit";
    var bar = document.createElement("div");
    bar.id = "wsEditBar";
    bar.innerHTML = '<span>Tap or drag anything</span><select aria-label="Shape"><option value="">Shape</option>' +
        Object.keys(SHAPES).map(function (s) { return "<option>" + s + "</option>"; }).join("") +
        '</select><input type="color" aria-label="Color" value="#6b21a8"><button type="button" data-a="del">🗑️ Delete</button><button type="button" data-a="reset">↺ Reset</button><button type="button" data-a="done">✔️ Done</button>';
    bar.className = "ws-none";
    document.body.appendChild(btn);
    document.body.appendChild(bar);

    // sit top-right, sliding left past anything already there
    function place() {
        var W = document.documentElement.clientWidth;
        btn.style.top = "10px";
        btn.style.right = "10px";
        var others = [].filter.call(document.querySelectorAll("button,a,input,select,[onclick],[class*=badge],[class*=warn]"), function (e) {
            return !e.closest("#wsEditBtn,#wsEditBar") && e.checkVisibility({ opacityProperty: true, visibilityProperty: true });
        }).map(function (e) { return e.getBoundingClientRect(); }).filter(function (r) { return r.width && r.width < W * 0.7 && r.height < 80; });
        for (var n = 0; n < 12; n++) {
            var b = btn.getBoundingClientRect();
            var h = others.filter(function (r) { return r.left < b.right + 4 && r.right > b.left - 4 && r.top < b.bottom && r.bottom > b.top; })[0];
            if (!h) return;
            var right = W - h.left + 8;
            if (right + b.width > W) break;
            btn.style.right = right + "px";
            if (h.top < 40) btn.style.top = Math.max(4, h.top + (h.height - 36) / 2) + "px";
        }
        // top row is full: drop just under it
        btn.style.right = "10px";
        for (var y = 10; y < 300; y += 8) {
            btn.style.top = y + "px";
            var c = btn.getBoundingClientRect();
            if (!others.some(function (r) { return r.left < c.right && r.right > c.left && r.top < c.bottom && r.bottom > c.top; })) return;
        }
    }
    function label() {
        var icon = on ? "✔️" : "✏️", small = window.innerWidth < 600;
        btn.textContent = small ? icon : icon + (on ? " Done" : " Edit");
        btn.title = on ? "Done editing" : "Edit this page";
        btn.setAttribute("aria-label", btn.title);
        btn.style.padding = small ? "0" : "";
        btn.style.width = small ? "36px" : "";
    }

    btn.onclick = function () {
        on = !on;
        label(); place();
        bar.style.display = on ? "flex" : "none";
        document.body.classList.toggle("ws-editing", on);
        if (!on) select(null);
    };
    bar.querySelector("select").onchange = function () {
        if (sel && this.value) { rec().shape = this.value; save(); apply(); }
    };
    bar.querySelector("input").oninput = function () {
        if (sel) { rec().color = this.value; save(); apply(); }
    };
    bar.onclick = function (e) {
        var a = e.target.dataset.a;
        if (a === "del" && sel) { rec().hidden = true; save(); apply(); select(null); }
        if (a === "done") btn.onclick();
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

    // follow the saved "workstudy-theme" (colors come from color.js's table)
    var themes = typeof THEMES !== "undefined" ? THEMES : null;
    function paint() {
        if (!themes) return;
        var name; try { name = localStorage.getItem("workstudy-theme"); } catch (e) {}
        var t = themes[name] || themes.purple;
        [btn, bar].forEach(function (el) {
            ["c1", "c2", "panel"].forEach(function (k) { el.style.setProperty("--ws-" + k, t[k]); });
        });
    }
    if (themes) paint();
    else fetch(new URL("color.js", src)).then(function (r) { return r.text(); }).then(function (js) {
        themes = new Function(js.split("const DEFAULT_THEME")[0] + "return THEMES")();
        paint();
    }).catch(function () {});
    new MutationObserver(function () { setTimeout(paint); }).observe(document.documentElement, { attributeFilter: ["style"] });
    window.addEventListener("storage", paint);

    label(); apply(); place();
    window.addEventListener("load", function () { apply(); place(); });
    window.addEventListener("resize", function () { label(); apply(); place(); });
    document.fonts.ready.then(place);
    setTimeout(place, 1500);
    // re-apply to content that scripts render later
    var t;
    new MutationObserver(function () { clearTimeout(t); t = setTimeout(function () { apply(); place(); }, 150); })
        .observe(document.body, { childList: true, subtree: true });
})();
