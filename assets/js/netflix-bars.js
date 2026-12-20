// Grows the bar charts and counts up their labels the first time each one scrolls into view.
(function () {
    if (!('IntersectionObserver' in window) || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    var TIME = 1100, STAGGER = 130;

    function bars(chart) {
        var out = [];
        chart.querySelectorAll('svg').forEach(function (svg) {
            svg.querySelectorAll('rect').forEach(function (rect, i) {
                var label = rect.nextElementSibling, text = label.textContent, pct = text.indexOf('%') > 0;
                out.push({
                    rect: rect, label: label, text: text, pct: pct, i: i,
                    x: +rect.getAttribute('x'), width: +rect.getAttribute('width'), labelX: +label.getAttribute('x'),
                    from: pct ? 0 : 0.5, to: parseFloat(text) // the ROC AUC bars start at 0.50
                });
            });
        });
        return out;
    }
    function draw(b, p) {
        var n = b.from + (b.to - b.from) * p;
        b.rect.setAttribute('width', b.width * p);
        b.label.setAttribute('x', b.labelX - b.width * (1 - p));
        b.label.textContent = p === 1 ? b.text : b.pct ? Math.round(n) + '%' : n.toFixed(2);
    }
    function play(list) {
        var start = null;
        requestAnimationFrame(function step(now) {
            if (start === null) start = now;
            var busy = false;
            list.forEach(function (b) {
                var t = Math.min(1, Math.max(0, (now - start - b.i * STAGGER) / TIME));
                draw(b, t === 1 ? 1 : 1 - Math.pow(1 - t, 3));
                if (t < 1) busy = true;
            });
            if (busy) requestAnimationFrame(step);
        });
    }
    var seen = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            seen.unobserve(e.target);
            play(e.target.bars);
        });
    }, { threshold: 0.35 });

    document.querySelectorAll('main div[role=img]').forEach(function (chart) {
        if (!chart.querySelector('rect')) return;
        chart.bars = bars(chart);
        chart.bars.forEach(function (b) { draw(b, 0); });
        seen.observe(chart);
    });
})();
