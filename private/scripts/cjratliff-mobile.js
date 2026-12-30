"use strict";

// theme: phone layout helpers, styled in css/cjratliff.css
(() => {
    const narrow = window.matchMedia("(max-width: 768px)");
    const CARD_HEIGHT = 84; // includes the gap between cards

    // the cards are laid out by column name, and only one speed is shown
    const tagCells = (table) => {
        const updateRow = table.updateRow;
        table.updateRow = function(tr, fullUpdate) {
            updateRow.call(this, tr, fullUpdate);
            const cells = this.getRowCells(tr);
            this.columns.forEach((column, i) => {
                cells[i].dataset.col = column.name;
            });
            const progress = this.rows.get(tr.rowId)?.full_data.progress;
            tr.classList.toggle("cj-downloading", progress < 1);
            const status = cells[this.columns.findIndex(column => column.name === "status")];
            if (status && (progress < 1))
                status.dataset.percent = window.qBittorrent.Misc.friendlyPercentage(progress);
            else
                delete status?.dataset.percent;
        };

        const setup = table.setup;
        table.setup = function(...args) {
            setup.apply(this, args);
            if (narrow.matches)
                this.rowHeight = CARD_HEIGHT;
        };
    };

    const button = (id, text, bodyClass) => {
        const element = document.createElement("button");
        element.type = "button";
        element.id = id;
        element.className = "cj-button cj-mobile-only";
        element.textContent = text;
        element.addEventListener("click", (event) => {
            event.stopPropagation();
            document.body.classList.toggle(bodyClass);
            if (bodyClass === "cj-details-open")
                element.textContent = document.body.classList.contains(bodyClass) ? "Close" : text;
        });
        return element;
    };

    // The stock long-press menu positions itself from pageX/pageY of the touchstart
    // event, which touch events don't have, so it opens off screen. Supply them.
    document.addEventListener("touchstart", (event) => {
        const { pageX, pageY } = event.touches[0];
        Object.defineProperties(event, { pageX: { value: pageX }, pageY: { value: pageY } });
    }, { capture: true, passive: true });

    tagCells(window.torrentsTable);

    const toolbar = document.getElementById("mochaToolbar");
    toolbar.prepend(button("cjFilters", "Filters", "cj-drawer-open"));
    toolbar.querySelector("#mainWindowTabs").before(button("cjDetails", "Details", "cj-details-open"));

    // tapping outside the drawer, or picking a filter, closes it
    document.addEventListener("click", (event) => {
        const inDrawer = event.target.closest("#filtersColumn");
        if (!inDrawer || event.target.closest("span.link"))
            document.body.classList.remove("cj-drawer-open");
    }, true);

    // row height differs between layouts, so rebuild when crossing the breakpoint
    narrow.addEventListener("change", () => window.location.reload());
})();
