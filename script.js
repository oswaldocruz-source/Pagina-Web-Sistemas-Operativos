document.addEventListener("DOMContentLoaded", () => {
  const chapters = document.querySelectorAll("section.chapter");
  const tocLinks = document.querySelectorAll("aside.toc a");
  const tocContainer = document.querySelector("aside.toc");

  // 1. Marcar el capítulo visible en el índice al hacer scroll
  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const id = entry.target.getAttribute("id");
          tocLinks.forEach((link) => {
            const active = link.getAttribute("href") === `#${id}`;
            link.style.fontWeight = active ? "700" : "400";
            link.style.color = active ? "var(--acento)" : "";
          });
        }
      });
    },
    { rootMargin: "-20% 0px -65% 0px" }
  );

  chapters.forEach((chapter) => observer.observe(chapter));

  // Limpiar subrayados azules anteriores
  function clearHighlights(root) {
    const marks = root.querySelectorAll("mark.term-highlight");
    marks.forEach((mark) => {
      const parent = mark.parentNode;
      parent.replaceChild(document.createTextNode(mark.textContent), mark);
      parent.normalize();
    });
  }

  // Escapar caracteres especiales para expresión regular
  function escapeRegExp(str) {
    return str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }

  // Subrayar coincidencias en azul dentro de nodos de texto de un capítulo
  function highlightTerm(container, term) {
    const regex = new RegExp(`(${escapeRegExp(term)})`, "gi");
    const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
      acceptNode(node) {
        if (!node.nodeValue.trim()) return NodeFilter.FILTER_REJECT;
        const parentTag = node.parentElement ? node.parentElement.tagName : "";
        if (["SCRIPT", "STYLE", "MARK"].includes(parentTag)) {
          return NodeFilter.FILTER_REJECT;
        }
        return NodeFilter.FILTER_ACCEPT;
      }
    });

    const textNodes = [];
    let currentNode;
    while ((currentNode = walker.nextNode())) {
      textNodes.push(currentNode);
    }

    let matchCount = 0;
    textNodes.forEach((node) => {
      const text = node.nodeValue;
      regex.lastIndex = 0;
      if (!regex.test(text)) return;

      const fragment = document.createDocumentFragment();
      let lastIndex = 0;
      regex.lastIndex = 0;

      let match;
      while ((match = regex.exec(text)) !== null) {
        matchCount++;
        if (match.index > lastIndex) {
          fragment.appendChild(document.createTextNode(text.slice(lastIndex, match.index)));
        }

        const mark = document.createElement("mark");
        mark.className = "term-highlight";
        mark.textContent = match[0];
        mark.style.backgroundColor = "transparent";
        mark.style.color = "inherit";
        mark.style.textDecoration = "underline";
        mark.style.textDecorationColor = "#2563eb";
        mark.style.textDecorationThickness = "2px";
        mark.style.textUnderlineOffset = "3px";

        fragment.appendChild(mark);
        lastIndex = match.index + match[0].length;
      }

      if (lastIndex < text.length) {
        fragment.appendChild(document.createTextNode(text.slice(lastIndex)));
      }

      node.parentNode.replaceChild(fragment, node);
    });

    return matchCount > 0;
  }

  // 2. Buscador rápido con subrayado azul en coincidencias
  if (tocContainer && chapters.length > 0) {
    const searchInput = document.createElement("input");
    searchInput.type = "search";
    searchInput.placeholder = "Buscar tema o término...";
    searchInput.setAttribute("aria-label", "Buscar tema o término en los apuntes");
    searchInput.style.width = "100%";
    searchInput.style.padding = "0.45rem 0.6rem";
    searchInput.style.marginBottom = "0.9rem";
    searchInput.style.border = "1px solid var(--linea)";
    searchInput.style.background = "var(--superficie)";
    searchInput.style.color = "var(--tinta)";
    searchInput.style.fontSize = "0.88rem";

    tocContainer.insertBefore(searchInput, tocContainer.querySelector("p"));

    searchInput.addEventListener("input", () => {
      const term = searchInput.value.trim();
      const lowerTerm = term.toLowerCase();

      chapters.forEach((chapter) => {
        clearHighlights(chapter);

        if (!lowerTerm) {
          chapter.style.display = "";
          return;
        }

        const hasMatch = highlightTerm(chapter, term);
        chapter.style.display = hasMatch ? "" : "none";
      });
    });
  }
});