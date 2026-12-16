const apiUrl = "../api/portfolio_api.php";
const loginPanel = document.getElementById("loginPanel");
const editorPanel = document.getElementById("editorPanel");
const loginStatus = document.getElementById("loginStatus");
const saveStatus = document.getElementById("saveStatus");
let content = {};
let currentAdminPage = "profile";
const recordPages = {};
const recordsPerPage = 5;

const configs = {
    competencies: { title: "Competencies", fields: { title: "Title", description: "Description" } },
    education: { title: "Education", fields: { date_range: "Date", institution: "Institution", course: "Course", location: "Location", graduation: "Graduation" } },
    coursework: { title: "Coursework", fields: { title: "Title", description: "Description", certificate: "Certificate", date_label: "Date", image_url: "Certificate photo" } },
    projects: { title: "Projects", fields: { title: "Title", description: "Description", technologies: "Technologies", achievement: "Achievement", link: "Link", date_label: "Date", image_url: "Project image", demo_url: "Live demo URL", source_url: "Source code URL" } },
    leadership: { title: "Leadership", fields: { title: "Title", role: "Role", description: "Description", achievement: "Achievement", date_label: "Date" } },
    links: { title: "Portfolio Links", fields: { label: "Label", url: "URL" } },
    references: { title: "References", fields: { name: "Name", position: "Position", email: "Email", phone: "Phone" } },
    skill_groups: { title: "Skill Groups", fields: { group_name: "Group name" } },
    skill_items: { title: "Skill Items", fields: { group_id: "Group ID", name: "Skill", level: "Level" } },
    custom_sections: { title: "Custom Sections", fields: { title: "Section title", intro: "Introduction" } },
    custom_section_items: { title: "Section cards", fields: { title: "Title", description: "Description", image_url: "Photo or certificate", link_url: "Link URL", link_label: "Link label" } }
};

function setStatus(element, message, error = false) { element.textContent = message; element.className = `status${message ? error ? " is-error" : " is-success" : ""}`; }
async function request(url, options = {}) { const response = await fetch(url, options); const result = await response.json(); if (!response.ok || result.status !== "success") throw new Error(result.message || "Request failed."); return result; }
function escapeHtml(value) { return String(value ?? "").replace(/[&<>\"']/g, character => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#039;" }[character])); }
function inputHtml(key, label, value = "", scope = "record") {
    if (key === "image_url") {
        const previewUrl = adminImageUrl(value);
        const id = `field-${scope}-${key}`;
        return `<div class="form-field image-field"><label for="${id}">${label} (optional)</label><input id="${id}" name="${key}" type="text" value="${escapeHtml(value)}" placeholder="Image URL or upload a file"><label class="file-label" for="field-${scope}-image-file">Upload image (JPEG, PNG, GIF, or WebP; max 5 MB)</label><input id="field-${scope}-image-file" name="image_file" type="file" accept="image/jpeg,image/png,image/gif,image/webp"><img class="admin-image-preview" alt="Selected image preview" ${previewUrl ? `src="${escapeHtml(previewUrl)}"` : "hidden"}><button class="remove-image-button" type="button" ${value ? "" : "hidden"}>Remove photo</button></div>`;
    }
    const area = ["description", "objective", "achievement", "subtitle"].includes(key);
    const type = key === "email" ? "email" : ["url", "linkedin", "github", "link", "demo_url", "source_url", "link_url"].includes(key) ? "url" : key === "phone" ? "tel" : "text";
    const id = `field-${scope}-${key}`;
    const control = area
        ? `<textarea id="${id}" name="${key}" rows="4">${escapeHtml(value)}</textarea>`
        : `<input id="${id}" name="${key}" type="${type}" value="${escapeHtml(value)}">`;
    return `<div class="form-field"><label for="${id}">${label}</label>${control}</div>`;
}
function formData(form) {
    return Object.fromEntries([...new FormData(form).entries()].filter(([, value]) => typeof value === "string"));
}
function adminImageUrl(value) {
    const source = String(value ?? "").trim();
    if (/^uploads\/[a-zA-Z0-9._-]+$/.test(source)) return `../${source}`;
    try {
        const parsed = new URL(source);
        return ["https:", "http:"].includes(parsed.protocol) ? parsed.href : "";
    } catch {
        return "";
    }
}
async function formPayload(form) {
    const payload = formData(form);
    const image = form.querySelector('input[name="image_file"]')?.files?.[0];
    if (image) {
        const upload = new FormData();
        upload.append("image", image);
        const result = await request(`${apiUrl}?action=upload`, { method: "POST", body: upload });
        payload.image_url = result.path;
    }
    return payload;
}
function setupImageField(container) {
    const input = container.querySelector('input[name="image_file"]');
    const urlInput = container.querySelector('input[name="image_url"]');
    const preview = container.querySelector(".admin-image-preview");
    const removeButton = container.querySelector(".remove-image-button");
    if (!input || !urlInput || !preview || !removeButton) return;
    const showPreview = source => {
        const url = adminImageUrl(source);
        preview.src = url;
        preview.hidden = !url;
        removeButton.hidden = !source;
    };
    input.addEventListener("change", () => {
        const image = input.files?.[0];
        if (image) {
            preview.src = URL.createObjectURL(image);
            preview.hidden = false;
            removeButton.hidden = false;
        }
    });
    urlInput.addEventListener("input", () => showPreview(urlInput.value.trim()));
    removeButton.addEventListener("click", () => {
        urlInput.value = "";
        input.value = "";
        preview.removeAttribute("src");
        preview.hidden = true;
        removeButton.hidden = true;
    });
}

function renderSingleton(section, data) {
    const fields = section === "profile" ? { eyebrow: "Short intro (above your name)", name: "Name", subtitle: "Subtitle", birthdate: "Birthdate", phone: "Phone", email: "Email", objective: "Objective", image_url: "Profile photo" } : { copyright: "Copyright", email: "Email", phone: "Phone", linkedin: "LinkedIn URL", github: "GitHub URL" };
    const form = document.getElementById(`${section}Form`);
    form.innerHTML = Object.entries(fields).map(([key, label]) => inputHtml(key, label, data[key], section)).join("");
    setupImageField(form);
}

function renderCrud(section) {
    const config = configs[section];
    const rows = content[section] || [];
    const pageCount = Math.max(1, Math.ceil(rows.length / recordsPerPage));
    recordPages[section] = Math.min(recordPages[section] || 0, pageCount - 1);
    const start = recordPages[section] * recordsPerPage;
    const visibleRows = rows.slice(start, start + recordsPerPage);
    const cards = visibleRows.map(row => `<article class="record"><div>${Object.entries(config.fields).map(([key, label]) => `<div class="record-field"><small>${label}</small><span>${escapeHtml(row[key])}</span></div>`).join("")}</div><div class="record-actions"><button class="edit-button" type="button" data-section="${section}" data-id="${row.id}">Edit</button><button class="delete-button" type="button" data-section="${section}" data-id="${row.id}">Delete</button></div></article>`).join("");
    const sectionElement = document.createElement("section"); sectionElement.className = "panel crud-panel";
    const singular = { competencies: "Competency", references: "Reference", coursework: "Coursework", projects: "Project", education: "Education", leadership: "Leadership", links: "Link", skill_groups: "Skill Group", skill_items: "Skill Item" }[section];
    sectionElement.classList.add("admin-page");
    sectionElement.dataset.adminPage = section;
    sectionElement.dataset.crudSection = section;
    sectionElement.hidden = currentAdminPage !== section;
    const recordPagination = rows.length > recordsPerPage ? `<nav class="pagination record-pagination" aria-label="${config.title} record pages"><button type="button" data-record-page="${section}" data-direction="-1" ${recordPages[section] === 0 ? "disabled" : ""}>Previous</button><span>Showing ${start + 1}–${Math.min(start + recordsPerPage, rows.length)} of ${rows.length}</span><button type="button" data-record-page="${section}" data-direction="1" ${recordPages[section] === pageCount - 1 ? "disabled" : ""}>Next</button></nav>` : "";
    sectionElement.innerHTML = `<div class="section-title"><div><p class="kicker">Manage records</p><h2>${config.title}</h2></div><button class="add-button" type="button" data-add="${section}"><span aria-hidden="true">+</span> Add ${singular}</button></div><p class="section-description">Manage the ${config.title.toLowerCase()} displayed on your portfolio.</p><div class="records">${cards || "<p class=\"empty\">Nothing here yet. Add your first ${singular.toLowerCase()} to get started.</p>"}</div>${recordPagination}`;
    const existingSection = document.querySelector(`[data-crud-section="${section}"]`);
    if (existingSection) existingSection.replaceWith(sectionElement);
    else document.getElementById("crudSections").appendChild(sectionElement);
}

function getAdminPages() {
    return ["profile", "footer", ...Object.keys(configs).filter(section => !section.startsWith("custom_")), "custom-sections", ...(content.custom_sections || []).map(section => `custom-section-${section.id}`)];
}

function renderCustomSectionManager() {
    const sections = content.custom_sections || [];
    const list = document.getElementById("customSectionList");
    const cards = sections.map(section => `<article class="custom-section-card">
        <div class="custom-section-card-copy"><h3>${escapeHtml(section.title)}</h3><p>${escapeHtml(section.intro || "No introduction added.")}</p><small>${section.items.length} ${section.items.length === 1 ? "item" : "items"}</small></div>
        <div class="custom-section-actions"><button type="button" class="edit-button" data-admin-page="custom-section-${section.id}">Manage items</button><button type="button" class="edit-button" data-edit-custom-section="${section.id}">Edit section</button><button type="button" class="delete-button" data-delete-custom-section="${section.id}">Remove</button></div>
    </article>`).join("");
    list.innerHTML = cards || `<p class="empty">No custom sections yet. Create one to add content such as awards, certifications, volunteering, or interests.</p>`;
}

function renderCustomSection(section) {
    const pageKey = `custom-section-${section.id}`;
    const rows = section.items || [];
    const pageCount = Math.max(1, Math.ceil(rows.length / recordsPerPage));
    recordPages[pageKey] = Math.min(recordPages[pageKey] || 0, pageCount - 1);
    const start = recordPages[pageKey] * recordsPerPage;
    const visibleRows = rows.slice(start, start + recordsPerPage);
    const cards = visibleRows.map(item => {
        const imageUrl = adminImageUrl(item.image_url);
        return `<article class="record"><div class="custom-entry-copy">${imageUrl ? `<img class="record-image" src="${escapeHtml(imageUrl)}" alt="">` : ""}<div class="record-field"><small>Title</small><span>${escapeHtml(item.title)}</span></div><div class="record-field"><small>Description</small><span>${escapeHtml(item.description)}</span></div>${item.link_url ? `<div class="record-field"><small>${escapeHtml(item.link_label || "Link")}</small><span>${escapeHtml(item.link_url)}</span></div>` : ""}</div><div class="record-actions"><button type="button" class="edit-button" data-edit-custom-item="${item.id}" data-section-id="${section.id}">Edit</button><button type="button" class="delete-button" data-delete-custom-item="${item.id}" data-section-id="${section.id}">Delete</button></div></article>`;
    }).join("");
    const pagination = rows.length > recordsPerPage ? `<nav class="pagination record-pagination" aria-label="${escapeHtml(section.title)} item pages"><button type="button" data-record-page="${pageKey}" data-direction="-1" ${recordPages[pageKey] === 0 ? "disabled" : ""}>Previous</button><span>Showing ${start + 1}–${Math.min(start + recordsPerPage, rows.length)} of ${rows.length}</span><button type="button" data-record-page="${pageKey}" data-direction="1" ${recordPages[pageKey] === pageCount - 1 ? "disabled" : ""}>Next</button></nav>` : "";
    let page = document.querySelector(`[data-custom-admin-section="${section.id}"]`);
    if (!page) {
        page = document.createElement("section");
        page.className = "panel admin-page";
        page.dataset.adminPage = pageKey;
        page.dataset.customAdminSection = section.id;
        document.getElementById("crudSections").appendChild(page);
    }
    page.hidden = currentAdminPage !== pageKey;
    page.innerHTML = `<div class="section-title"><div><p class="kicker">Custom section</p><h2>${escapeHtml(section.title)}</h2></div><div class="custom-section-actions"><button type="button" class="edit-button" data-edit-custom-section="${section.id}">Edit section</button><button type="button" class="delete-button" data-delete-custom-section="${section.id}">Remove section</button><button type="button" class="add-button" data-add-custom-item="${section.id}"><span aria-hidden="true">+</span> Add item</button></div></div><p class="section-description">${escapeHtml(section.intro || "Add an optional introduction from Edit section.")}</p><div class="records">${cards || `<p class="empty">No items yet. Add the first item to this section.</p>`}</div>${pagination}`;
}

function renderAdminPagination() {
    const pages = getAdminPages();
    if (!pages.includes(currentAdminPage)) currentAdminPage = "custom-sections";
    document.querySelectorAll(".admin-page").forEach(page => { page.hidden = page.dataset.adminPage !== currentAdminPage; });
    document.getElementById("adminPagination").innerHTML = pages.map((page, index) => {
        const custom = page.startsWith("custom-section-") ? (content.custom_sections || []).find(section => `custom-section-${section.id}` === page) : null;
        const title = page === "profile" ? "Profile" : page === "footer" ? "Footer" : page === "custom-sections" ? "Custom sections" : custom ? custom.title : configs[page].title;
        const count = custom ? custom.items.length : Array.isArray(content[page]) ? content[page].length : null;
        const current = page === currentAdminPage;
        const navItem = `<button class="section-nav-button${current ? " is-current" : ""}" type="button" data-admin-page="${page}" aria-current="${current ? "page" : "false"}"><span>${escapeHtml(title)}</span>${count === null ? "" : `<small>${count} ${count === 1 ? "item" : "items"}</small>`}</button>`;
        if (page.startsWith("custom-section-")) return "";
        return page === "custom-sections" ? `<div class="section-nav-group"><p class="kicker">Custom content</p>${navItem}</div>${(content.custom_sections || []).map(section => {
            const key = `custom-section-${section.id}`;
            const selected = key === currentAdminPage;
            return `<button class="section-nav-button custom-nav-item${selected ? " is-current" : ""}" type="button" data-admin-page="${key}" aria-current="${selected ? "page" : "false"}"><span>${escapeHtml(section.title)}</span><small>${section.items.length}</small></button>`;
        }).join("")}` : navItem;
    }).join("");
}

function renderDashboard(result) {
    content = result.portfolio.content;
    loginPanel.hidden = true; editorPanel.hidden = false; document.getElementById("logoutButton").hidden = false;
    document.getElementById("updatedAt").textContent = result.portfolio.updated_at ? `Last updated ${result.portfolio.updated_at}` : "Your content is ready to edit";
    renderSingleton("profile", content.profile || {}); renderSingleton("footer", content.footer || {});
    document.getElementById("crudSections").innerHTML = "";
    Object.keys(configs).filter(section => !section.startsWith("custom_")).forEach(renderCrud);
    renderCustomSectionManager();
    (content.custom_sections || []).forEach(renderCustomSection);
    renderAdminPagination();
}

async function load() { try { const result = await request(apiUrl); if (result.authenticated) renderDashboard(result); } catch (error) { setStatus(loginStatus, error.message, true); } }
async function reload() { renderDashboard(await request(apiUrl)); }

document.getElementById("loginForm").addEventListener("submit", async event => { event.preventDefault(); setStatus(loginStatus, "Signing in..."); try { await request(`${apiUrl}?action=login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ password: document.getElementById("password").value }) }); await reload(); } catch (error) { setStatus(loginStatus, error.message, true); } });

document.addEventListener("click", async event => {
    const button = event.target.closest("button"); if (!button) return;
    try {
        if (button.hasAttribute("data-admin-page")) {
            currentAdminPage = button.dataset.adminPage;
            renderAdminPagination();
            if (window.matchMedia("(max-width: 760px)").matches) document.querySelector(".workspace-content").scrollIntoView({ behavior: "smooth", block: "start" });
            return;
        }
        if (button.hasAttribute("data-add-custom-section")) { openModal("custom_sections"); return; }
        if (button.dataset.editCustomSection) {
            const section = (content.custom_sections || []).find(item => String(item.id) === button.dataset.editCustomSection);
            if (!section) throw new Error("This custom section no longer exists.");
            openModal("custom_sections", section);
            return;
        }
        if (button.dataset.deleteCustomSection) {
            const section = (content.custom_sections || []).find(item => String(item.id) === button.dataset.deleteCustomSection);
            if (!section) throw new Error("This custom section no longer exists.");
            const detail = section.items.length ? ` This also permanently removes its ${section.items.length} ${section.items.length === 1 ? "item" : "items"}.` : "";
            if (!confirm(`Remove the "${section.title}" section?${detail}`)) return;
            await request(`${apiUrl}?section=custom_sections&id=${section.id}`, { method: "DELETE" });
            currentAdminPage = "custom-sections";
            setStatus(saveStatus, "Custom section removed.");
            await reload();
            return;
        }
        if (button.dataset.addCustomItem) {
            const section = (content.custom_sections || []).find(item => String(item.id) === button.dataset.addCustomItem);
            if (!section) throw new Error("This custom section no longer exists.");
            openModal("custom_section_items", {}, section.id);
            return;
        }
        if (button.dataset.editCustomItem) {
            const section = (content.custom_sections || []).find(item => String(item.id) === button.dataset.sectionId);
            const item = section?.items.find(entry => String(entry.id) === button.dataset.editCustomItem);
            if (!item) throw new Error("This custom section item no longer exists.");
            openModal("custom_section_items", item, section.id);
            return;
        }
        if (button.dataset.deleteCustomItem) {
            if (!confirm("Delete this section item?")) return;
            await request(`${apiUrl}?section=custom_section_items&id=${button.dataset.deleteCustomItem}`, { method: "DELETE" });
            setStatus(saveStatus, "Section item deleted.");
            await reload();
            return;
        }
        if (button.dataset.recordPage) {
            const pageKey = button.dataset.recordPage;
            recordPages[pageKey] = (recordPages[pageKey] || 0) + Number(button.dataset.direction);
            if (pageKey.startsWith("custom-section-")) {
                const sectionId = pageKey.slice("custom-section-".length);
                const customSection = (content.custom_sections || []).find(item => String(item.id) === sectionId);
                if (customSection) renderCustomSection(customSection);
            } else {
                renderCrud(pageKey);
            }
            return;
        }
        if (button.id === "logoutButton") { await request(`${apiUrl}?action=logout`, { method: "DELETE" }); location.reload(); return; }
        if (button.dataset.singleton) { const form = document.getElementById(`${button.dataset.singleton}Form`); const payload = await formPayload(form); await request(`${apiUrl}?section=${button.dataset.singleton}`, { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) }); setStatus(saveStatus, "Changes saved successfully."); await reload(); return; }
        if (button.dataset.add) { openModal(button.dataset.add); return; }
        if (button.classList.contains("edit-button")) { const row = (content[button.dataset.section] || []).find(item => String(item.id) === button.dataset.id); openModal(button.dataset.section, row); return; }
        if (button.classList.contains("delete-button")) { if (!confirm("Delete this record?")) return; await request(`${apiUrl}?section=${button.dataset.section}&id=${button.dataset.id}`, { method: "DELETE" }); setStatus(saveStatus, "Record deleted."); await reload(); }
    } catch (error) { setStatus(saveStatus, error.message, true); }
});

function openModal(section, row = {}, customSectionId = null) {
    const config = configs[section];
    const modal = document.createElement("div");
    const trigger = document.activeElement;
    modal.className = "modal";
    modal.innerHTML = `<div class="modal-content" role="dialog" aria-modal="true" aria-labelledby="modalTitle"><button class="modal-close" type="button" aria-label="Close dialog">&times;</button><p class="kicker">${row.id ? "Edit record" : "New record"}</p><h2 id="modalTitle">${row.id ? "Edit" : "Add"} ${config.title}</h2><form class="record-form">${Object.entries(config.fields).map(([key, label]) => inputHtml(key, label, row[key], section)).join("")}<button type="submit">Save record</button></form><p class="status modal-status" role="status" aria-live="polite"></p></div>`;
    document.body.appendChild(modal);
    const closeModal = () => {
        modal.remove();
        if (trigger instanceof HTMLElement) trigger.focus();
    };
    modal.querySelector(".modal-close").onclick = closeModal;
    modal.addEventListener("click", event => { if (event.target === modal) closeModal(); });
    modal.addEventListener("keydown", event => { if (event.key === "Escape") closeModal(); });
    modal.querySelector("input, textarea")?.focus();
    setupImageField(modal);
    const titleInput = modal.querySelector('input[name="title"]');
    if (titleInput && ["custom_sections", "custom_section_items"].includes(section)) titleInput.required = true;
    modal.querySelector("form").onsubmit = async event => {
        event.preventDefault();
        const submitButton = event.target.querySelector('button[type="submit"]');
        submitButton.disabled = true;
        submitButton.textContent = "Saving...";
        try {
            const payload = await formPayload(event.target);
            const sectionIdParam = section === "custom_section_items" && customSectionId ? `&section_id=${customSectionId}` : "";
            await request(`${apiUrl}?section=${section}${row.id ? `&id=${row.id}` : sectionIdParam}`, { method: row.id ? "PUT" : "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
            closeModal();
            setStatus(saveStatus, "Record saved successfully.");
            await reload();
            if (section === "custom_sections" && !row.id) {
                const createdSection = content.custom_sections.find(item => item.title === payload.title);
                if (!createdSection) {
                    setStatus(saveStatus, "The section was saved but could not be loaded. Refresh and try again.", true);
                    renderAdminPagination();
                    return;
                }
                currentAdminPage = `custom-section-${createdSection.id}`;
            } else if (section === "custom_section_items" && customSectionId) currentAdminPage = `custom-section-${customSectionId}`;
            renderAdminPagination();
        } catch (error) {
            submitButton.disabled = false;
            submitButton.textContent = "Save record";
            setStatus(modal.querySelector(".modal-status"), error.message, true);
        }
    };
}
load();
