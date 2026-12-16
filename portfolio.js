const apiUrl = "api/portfolio_api.php";

const escapeHtml = value => String(value ?? "").replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;"
}[character]));

const isValidEmail = value => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value ?? ""));

function externalLink(url, label, className = "") {
    const value = String(url ?? "").trim();
    let safeUrl = "";

    try {
        const parsed = new URL(value);
        if (parsed.protocol === "https:" || parsed.protocol === "http:") safeUrl = parsed.href;
    } catch {
        safeUrl = "";
    }

    if (!safeUrl) return `<span>${escapeHtml(label || value)}</span>`;
    return `<a${className ? ` class="${className}"` : ""} href="${escapeHtml(safeUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label || value)}</a>`;
}

function safeImageUrl(value) {
    const source = String(value ?? "").trim();
    if (/^uploads\/[a-zA-Z0-9._-]+$/.test(source)) return source;
    try {
        const parsed = new URL(source);
        return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
        return "";
    }
}

function section(id, eyebrow, title, body, alternate = false) {
    if (!body.trim()) return "";
    return `<section class="section${alternate ? " alt-bg" : ""}" id="${id}"><div class="section-shell"><div class="section-heading"><p class="eyebrow">${escapeHtml(eyebrow)}</p><h2>${escapeHtml(title)}</h2></div>${body}</div></section>`;
}

function cards(items, renderer, className = "three-col") {
    return (items || []).length
        ? `<div class="card-grid ${className}">${items.map(renderer).join("")}</div>`
        : "";
}

function contactItem(label, value, href) {
    if (!String(value ?? "").trim()) return "";
    const content = href
        ? `<a href="${escapeHtml(href)}">${escapeHtml(value)}</a>`
        : escapeHtml(value);
    return `<li><span>${escapeHtml(label)}</span>${content}</li>`;
}

function renderPortfolio(data) {
    const profile = data.profile || {};
    const footer = data.footer || {};
    const name = profile.name || "Your Name";
    const navItems = [
        ["competencies", "Strengths", data.competencies?.length],
        ["education", "Education", data.education?.length],
        ["coursework", "Coursework", data.coursework?.length],
        ["projects", "Projects", data.projects?.length],
        ["skills", "Skills", data.skills?.length],
        ["leadership", "Leadership", data.leadership?.length],
        ["portfolio-links", "Links", data.links?.length],
        ...(data.custom_sections || []).map(item => [`custom-section-${item.id}`, item.title, item.items?.length || item.intro?.trim()])
    ].filter(([, , count]) => count).map(([id, label]) => `<a href="#${escapeHtml(id)}">${escapeHtml(label)}</a>`);

    document.title = `Portfolio | ${name}`;

    const contactDetails = [
        contactItem("Email", profile.email, isValidEmail(profile.email) ? `mailto:${profile.email}` : ""),
        contactItem("Phone", profile.phone, /^[+()\d\s.-]+$/.test(profile.phone || "") ? `tel:${profile.phone.replace(/[^\d+]/g, "")}` : ""),
    ].filter(Boolean).join("");
    const objective = profile.objective?.trim()
        ? `<aside class="profile-card"><p class="eyebrow">What I’m working toward</p><h2>My objective</h2><p>${escapeHtml(profile.objective)}</p></aside>`
        : "";
    const profileImageUrl = safeImageUrl(profile.image_url);
    const heroAside = profileImageUrl || objective
        ? `<div class="hero-aside">${profileImageUrl ? `<img class="profile-photo" src="${escapeHtml(profileImageUrl)}" alt="${escapeHtml(name)}" fetchpriority="high">` : ""}${objective}</div>`
        : "";

    const contentSections = [
        section("competencies", "Core competencies", "What I bring", cards(data.competencies, item => `<article class="info-card"><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p></article>`)),
        section("education", "Education", "Academic background", (data.education || []).length ? `<div class="timeline">${data.education.map(item => `<article class="timeline-item"><p class="timeline-date">${escapeHtml(item.date_range)}</p><div class="timeline-content"><h3>${escapeHtml(item.institution)}</h3><p><strong>Course:</strong> ${escapeHtml(item.course)}</p><p><strong>Location:</strong> ${escapeHtml(item.location)}</p><p><strong>Graduation:</strong> ${escapeHtml(item.graduation)}</p></div></article>`).join("")}</div>` : "", true),
        section("coursework", "Coursework", "Relevant studies", cards(data.coursework, item => {
            const imageUrl = safeImageUrl(item.image_url);
            return `<article class="info-card">${imageUrl ? `<img class="coursework-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.certificate || item.title)} certificate" loading="lazy">` : ""}<h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p><p class="meta"><strong>Certificate:</strong> ${escapeHtml(item.certificate)}</p><p class="meta"><strong>Date:</strong> ${escapeHtml(item.date_label)}</p></article>`;
        })),
        section("projects", "Selected work", "Projects", (data.projects || []).length ? `<div class="project-list">${data.projects.map(item => {
            const imageUrl = safeImageUrl(item.image_url);
            const projectLinks = [
                item.demo_url ? externalLink(item.demo_url, "Live demo", "project-action") : "",
                item.source_url ? externalLink(item.source_url, "Source code", "project-action") : "",
                item.link ? externalLink(item.link, "View project", "project-action") : ""
            ].filter(Boolean).join("");
            return `<article class="project-item">${imageUrl ? `<img class="project-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(item.title)}" loading="lazy">` : ""}<p class="project-date">${escapeHtml(item.date_label)}</p><h3>${escapeHtml(item.title)}</h3><p>${escapeHtml(item.description)}</p>${item.technologies ? `<p class="project-meta"><strong>Tools:</strong> ${escapeHtml(item.technologies)}</p>` : ""}${item.achievement ? `<p class="project-meta"><strong>Outcome:</strong> ${escapeHtml(item.achievement)}</p>` : ""}${projectLinks ? `<div class="project-actions">${projectLinks}</div>` : ""}</article>`;
        }).join("")}</div>` : "", true),
        section("skills", "Skills and proficiency", "Technical strengths", (data.skills || []).length ? `<div class="skills-wrap">${data.skills.map(group => `<article class="skill-group"><h3>${escapeHtml(group.group)}</h3><ul>${(group.items || []).map(item => `<li><span>${escapeHtml(item.name)}</span><strong>${escapeHtml(item.level)}</strong></li>`).join("")}</ul></article>`).join("")}</div>` : ""),
        section("leadership", "Community", "Leadership and involvement", cards(data.leadership, item => `<article class="info-card"><p class="project-date">${escapeHtml(item.date_label)}</p><h3>${escapeHtml(item.title)}</h3><p><strong>${escapeHtml(item.role)}</strong></p><p>${escapeHtml(item.description)}</p>${item.achievement ? `<p class="meta"><strong>Contribution:</strong> ${escapeHtml(item.achievement)}</p>` : ""}</article>`, "two-col"), true),
        section("portfolio-links", "Around the web", "Find me online", (data.links || []).length ? `<div class="link-grid">${data.links.map(item => externalLink(item.url, item.label, "social-link")).join("")}</div>` : ""),
        section("references", "Recommendations", "References", cards(data.references, item => `<article class="reference-card"><h3>${escapeHtml(item.name)}</h3><p>${escapeHtml(item.position)}</p>${isValidEmail(item.email) ? `<p><a href="mailto:${escapeHtml(item.email)}">${escapeHtml(item.email)}</a></p>` : ""}${item.phone ? `<p>${escapeHtml(item.phone)}</p>` : ""}</article>`, "two-col"), true)
    ].filter(Boolean);
    const customSections = (data.custom_sections || []).map(item => {
        const entries = (item.items || []).map(entry => {
            const imageUrl = safeImageUrl(entry.image_url);
            const image = imageUrl ? `<img class="custom-entry-image" src="${escapeHtml(imageUrl)}" alt="${escapeHtml(entry.title)}" loading="lazy">` : "";
            const link = entry.link_url ? externalLink(entry.link_url, entry.link_label || "Learn more", "custom-entry-link") : "";
            return `<article class="custom-entry">${image}<div class="custom-entry-content"><h3>${escapeHtml(entry.title)}</h3>${entry.description ? `<p>${escapeHtml(entry.description)}</p>` : ""}${link}</div></article>`;
        }).join("");
        const body = `${item.intro ? `<p class="custom-section-intro">${escapeHtml(item.intro)}</p>` : ""}${entries ? `<div class="custom-entry-list">${entries}</div>` : ""}`;
        return section(`custom-section-${item.id}`, "More about me", item.title, body);
    }).filter(Boolean);

    const email = isValidEmail(footer.email) ? footer.email : "";
    const phone = /^[+()\d\s.-]+$/.test(footer.phone || "") ? footer.phone.replace(/[^\d+]/g, "") : "";
    const footerLinks = [
        email ? `<a href="mailto:${escapeHtml(email)}">Email</a>` : "",
        phone ? `<a href="tel:${escapeHtml(phone)}">Phone</a>` : "",
        footer.linkedin ? externalLink(footer.linkedin, "LinkedIn") : "",
        footer.github ? externalLink(footer.github, "GitHub") : ""
    ].filter(Boolean).join("");
    const currentYear = new Date().getFullYear();
    const copyright = footer.copyright || `${currentYear} ${name}`;

    const app = document.getElementById("portfolio-app");
    app.setAttribute("aria-busy", "false");
    app.innerHTML = `
        <header class="site-header">
            <nav class="topbar section-shell" aria-label="Main navigation">
                <a class="brand" href="#profile">${escapeHtml(name)}</a>
                <div class="nav-links">${navItems.join("")}<a href="#contact">Contact</a></div>
            </nav>
        </header>
        <main>
            <section class="hero" id="profile">
                <div class="hero-content section-shell">
                    <div class="profile-text">
                        <p class="eyebrow">${escapeHtml(profile.eyebrow || "Personal portfolio")}</p>
                        <h1>${escapeHtml(name)}</h1>
                        ${profile.subtitle ? `<p class="subtitle">${escapeHtml(profile.subtitle)}</p>` : ""}
                        <ul class="contact-list">${contactDetails}</ul>
                        <div class="hero-actions"><a class="button button-primary" href="#projects">Explore my work</a>${email ? `<a class="button button-secondary" href="mailto:${escapeHtml(email)}">Get in touch</a>` : ""}</div>
                    </div>
                    ${heroAside}
                </div>
                <a class="scroll-cue" href="#content-start">Scroll to explore <span aria-hidden="true">↓</span></a>
            </section>
            <div id="content-start">${[...contentSections, ...customSections].join("")}</div>
        </main>
        <footer class="site-footer" id="contact">
            <div class="section-shell footer-inner">
                <div><p class="eyebrow">Thanks for stopping by</p><p class="copyright">&copy; ${escapeHtml(copyright)}</p></div>
                <nav class="footer-links" aria-label="Contact links">${footerLinks}<a href="portfolio/index.php">Owner sign in</a></nav>
                <a class="back-to-top" href="#profile">Back to top ↑</a>
            </div>
        </footer>`;
}

fetch(apiUrl, { headers: { Accept: "application/json" } })
    .then(response => {
        if (!response.ok) throw new Error("Portfolio content is currently unavailable.");
        return response.json();
    })
    .then(result => {
        if (result.status !== "success") throw new Error(result.message || "Portfolio content is currently unavailable.");
        renderPortfolio(result.portfolio.content);
    })
    .catch(error => {
        const app = document.getElementById("portfolio-app");
        app.setAttribute("aria-busy", "false");
        app.innerHTML = `<main class="load-error"><p class="eyebrow">A quick pause</p><h1>Portfolio temporarily unavailable</h1><p>${escapeHtml(error.message || "Please try again in a moment.")}</p><a class="button button-primary" href="">Try again</a></main>`;
    });
