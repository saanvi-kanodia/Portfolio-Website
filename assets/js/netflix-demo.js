// Runs the exported random forest (netflix-forest.js) in the browser.
(function () {
    var data = window.NETFLIX_FOREST;

    // title = [type, genre, country, language, original, runtime]
    function isYes(node, title) {
        var f = data.features[node[0]], v = title[f[0]];
        if (f[0] === 5) return v <= node[1];
        if (f[1] !== null) return v === f[1];
        return !data.features.some(function (g) { return g[0] === f[0] && g[1] === v; }); // rare values
    }
    function walk(tree, title) {
        var i = 0, steps = [];
        while (Array.isArray(tree[i])) {
            var node = tree[i], yes = isYes(node, title);
            steps.push([node, yes]);
            // runtime: left = "or less"; categories are 0/1, so left = "no"
            i = (data.features[node[0]][0] === 5 ? yes : !yes) ? node[2] : node[3];
        }
        return { vote: tree[i], steps: steps };
    }
    function runForest(title) { return data.trees.map(function (t) { return walk(t, title); }); }
    if (typeof document === 'undefined') { window.runForest = runForest; return; }

    var $ = function (id) { return document.getElementById(id); };
    var form = $('rf-form'), grid = $('rf-trees'), picked = 0, results = [];
    var label = function (v) { return v === 'scifi' ? 'Sci-fi' : v.charAt(0).toUpperCase() + v.slice(1); };
    function fill(id, values, start) {
        values.forEach(function (v) { $(id).add(new Option(label(v), v, v === start, v === start)); });
    }
    fill('rf-genre', data.options.genre, 'comedy');
    fill('rf-country', data.options.country_of_origin, 'United States');
    fill('rf-language', data.options.language, 'English');

    data.trees.forEach(function (_, i) {
        var b = document.createElement('button');
        b.type = 'button'; b.dataset.i = i;
        b.innerHTML = '<svg viewBox="0 0 24 28" aria-hidden="true"><path d="M12 1 22 21H14V27H10V21H2Z"/></svg>';
        grid.appendChild(b);
    });

    function question(node) {
        var f = data.features[node[0]], v = f[1];
        if (f[0] === 5) return 'Runtime under ' + Math.ceil(node[1]) + ' minutes?';
        if (f[0] === 0) return v === 'MOVIE' ? 'Is it a film?' : 'Is it a show?';
        if (f[0] === 4) return v === 'Yes' ? 'Is it a Netflix original?' : 'Is it licensed?';
        var name = ['', 'genre', 'country', 'language'][f[0]];
        return v === null ? 'Is the ' + name + ' a rare one?' : 'Is the ' + name + ' ' + label(v) + '?';
    }
    function showTree() {
        Array.prototype.forEach.call(grid.children, function (b, i) {
            b.setAttribute('aria-pressed', i === picked); b.tabIndex = i === picked ? 0 : -1;
        });
        var r = results[picked], list = $('rf-path');
        $('rf-path-title').textContent = 'How tree ' + (picked + 1) + ' decided';
        list.textContent = '';
        r.steps.forEach(function (s) {
            var li = document.createElement('li'), a = document.createElement('strong');
            li.textContent = question(s[0]); a.textContent = s[1] ? 'Yes' : 'No';
            li.appendChild(a); list.appendChild(li);
        });
        var end = document.createElement('li');
        end.className = r.vote ? 'end yes' : 'end';
        end.textContent = r.vote ? 'Votes: 7 or higher' : 'Votes: below 7';
        list.appendChild(end);
    }
    function update() {
        var v = function (n) { return form.elements[n].value; };
        var title = [v('type'), v('genre'), v('country'), v('language'), v('original'), +v('runtime')];
        $('rf-minutes').textContent = v('runtime') + ' min' + (title[0] === 'SHOW' ? ' per episode' : '');
        results = runForest(title);
        var yes = 0;
        results.forEach(function (r, i) {
            yes += r.vote;
            grid.children[i].className = r.vote ? 'yes' : '';
            grid.children[i].setAttribute('aria-label', 'Tree ' + (i + 1) + ', votes ' + (r.vote ? '7 or higher' : 'below 7'));
        });
        $('rf-count').textContent = yes;
        $('rf-verdict').textContent = yes > 50 ? 'Prediction: rated 7 or higher' : yes === 50 ? 'Prediction: a tie, counted as below 7' : 'Prediction: rated below 7';
        var real = data.real[title[1] + '|' + title[0]] || [0, 0], kind = label(title[1]) + (title[0] === 'SHOW' ? ' shows' : ' films');
        $('rf-real').textContent = real[0] >= 20
            ? 'In the data: ' + Math.round(100 * real[1] / real[0]) + '% of ' + real[0].toLocaleString('en') + ' ' + kind.toLowerCase() + ' are rated 7 or higher.'
            : 'The data has only ' + real[0] + ' ' + kind.toLowerCase() + ', so treat this prediction with caution.';
        showTree();
    }
    form.addEventListener('input', function (e) {
        if (e.target.name === 'type') { // typical length for each format
            form.elements.runtime.max = e.target.value === 'SHOW' ? 90 : 200;
            form.elements.runtime.value = e.target.value === 'SHOW' ? 45 : 100;
        }
        update();
    });
    form.addEventListener('submit', function (e) { e.preventDefault(); });
    grid.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (b) { picked = +b.dataset.i; showTree(); }
    });
    grid.addEventListener('keydown', function (e) {
        var cols = getComputedStyle(grid).gridTemplateColumns.split(' ').length;
        var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
        if (!d) return;
        e.preventDefault(); picked = Math.max(0, Math.min(99, picked + d)); showTree(); grid.children[picked].focus();
    });
    update();
})();
