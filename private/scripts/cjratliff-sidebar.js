"use strict";

// theme: move the "(12)" after a sidebar filter's name into a right-aligned count
(() => {
    const split = (link) => {
        const label = link.lastElementChild?.matches("span") ? link.lastElementChild : link.lastChild;
        const text = label?.textContent.trim();
        // a name can itself end in parentheses, so never split our own result again
        if (!text || (text === link.cjName))
            return;

        const match = text.match(/^(.*) \((\d+|NaN)\)$/s);
        if (match === null)
            return;

        link.cjName = match[1];
        link.dataset.count = match[2];
        label.textContent = match[1];
    };

    const splitAll = () => {
        for (const link of document.querySelectorAll("ul.filterList span.link"))
            split(link);
    };

    // the filter lists are loaded and rewritten after this script runs
    new MutationObserver(splitAll).observe(document.getElementById("desktop"), { childList: true, subtree: true });
    splitAll();
})();
