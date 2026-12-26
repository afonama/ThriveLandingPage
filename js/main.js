"use strict";
/**
 * Project Thrive — shared behaviours for every page:
 * mobile navigation, scroll-reveal, eligibility accordion, flyer fallback.
 * Everything degrades gracefully without JavaScript.
 */
// Only now that JS is running do we hide reveal-animated elements (see CSS
// `.js .reveal`), so content is never invisible if scripting fails.
document.documentElement.classList.add("js");
/* ------------------------------------------------------------------ Nav */
function initNav() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("primary-nav");
    if (!toggle || !nav)
        return;
    const setOpen = (open) => {
        nav.classList.toggle("is-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    };
    toggle.addEventListener("click", () => {
        setOpen(toggle.getAttribute("aria-expanded") !== "true");
    });
    // Close after choosing a link (mobile single-page navigation feel).
    nav.addEventListener("click", (event) => {
        if (event.target instanceof HTMLAnchorElement) {
            setOpen(false);
        }
    });
    // Close when clicking outside the header, and on Escape.
    document.addEventListener("click", (event) => {
        if (!nav.classList.contains("is-open"))
            return;
        if (event.target instanceof Node && !toggle.contains(event.target) && !nav.contains(event.target)) {
            setOpen(false);
        }
    });
    document.addEventListener("keydown", (event) => {
        if (event.key === "Escape" && nav.classList.contains("is-open")) {
            setOpen(false);
            toggle.focus();
        }
    });
    // Reset state if the viewport grows to desktop size while open.
    const desktop = window.matchMedia("(min-width: 48rem)");
    const onChange = (event) => {
        if (event.matches)
            setOpen(false);
    };
    if (typeof desktop.addEventListener === "function") {
        desktop.addEventListener("change", onChange);
    }
}
/* --------------------------------------------------------- Scroll reveal */
function initReveal() {
    const elements = Array.from(document.querySelectorAll(".reveal"));
    if (elements.length === 0)
        return;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // Reduced motion (or no IntersectionObserver): show everything at once.
    if (reduceMotion || typeof IntersectionObserver === "undefined") {
        elements.forEach((el) => el.classList.add("is-visible"));
        return;
    }
    const observer = new IntersectionObserver((entries) => {
        for (const entry of entries) {
            if (entry.isIntersecting) {
                entry.target.classList.add("is-visible");
                observer.unobserve(entry.target);
            }
        }
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    elements.forEach((el) => observer.observe(el));
}
/* ------------------------------------------------------------- Accordion */
function initAccordion() {
    const accordion = document.querySelector("[data-accordion]");
    if (!accordion)
        return;
    const buttons = Array.from(accordion.querySelectorAll(".accordion__button"));
    const setExpanded = (button, expanded) => {
        button.setAttribute("aria-expanded", String(expanded));
        const panelId = button.getAttribute("aria-controls");
        const panel = panelId ? document.getElementById(panelId) : null;
        if (panel)
            panel.hidden = !expanded;
    };
    buttons.forEach((button, index) => {
        button.addEventListener("click", () => {
            const expanded = button.getAttribute("aria-expanded") !== "true";
            setExpanded(button, expanded);
        });
        // Arrow/Home/End key support between accordion headers (WAI-ARIA pattern).
        // Enter/Space work natively because these are real <button> elements.
        button.addEventListener("keydown", (event) => {
            let targetIndex = null;
            switch (event.key) {
                case "ArrowDown":
                    targetIndex = (index + 1) % buttons.length;
                    break;
                case "ArrowUp":
                    targetIndex = (index - 1 + buttons.length) % buttons.length;
                    break;
                case "Home":
                    targetIndex = 0;
                    break;
                case "End":
                    targetIndex = buttons.length - 1;
                    break;
                default:
                    return;
            }
            event.preventDefault();
            buttons[targetIndex]?.focus();
        });
    });
}
/* --------------------------------------------------------- Flyer fallback */
function initFlyer() {
    const image = document.getElementById("flyer-image");
    const fallback = document.getElementById("flyer-fallback");
    if (!image || !fallback)
        return;
    const showFallback = () => {
        image.hidden = true;
        fallback.hidden = false;
    };
    // Image already failed before this script ran (cached 404 etc.).
    if (image.complete && image.naturalWidth === 0) {
        showFallback();
        return;
    }
    image.addEventListener("error", showFallback);
}
/* ------------------------------------------------------------------ Init */
initNav();
initReveal();
initAccordion();
initFlyer();
