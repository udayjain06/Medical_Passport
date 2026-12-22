"use client";

import Image from "next/image";
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError, apiFetch, apiRequest } from "@/lib/api";
import { ExtractionReview } from "@/components/extraction-review";
import { DocumentSheet } from "@/components/document-sheet";
import { useLanguage } from "@/lib/i18n";

type Document = { id: string; original_filename: string; file_format: string; file_size: number; category: string; document_date: string | null; processing_status: string; created_at: string; can_edit: boolean };
type Profile = { id: string; role: string };
const categories = ["Prescription", "Laboratory Report", "Blood Report", "Discharge Summary", "Medical Certificate", "Imaging Report", "Vaccination Record", "Other"];
const hindiCategories: Record<string, string> = {
  Prescription: "नुस्खा", "Laboratory Report": "प्रयोगशाला रिपोर्ट", "Blood Report": "रक्त रिपोर्ट",
  "Discharge Summary": "छुट्टी का सारांश", "Medical Certificate": "चिकित्सा प्रमाणपत्र",
  "Imaging Report": "इमेजिंग रिपोर्ट", "Vaccination Record": "टीकाकरण रिकॉर्ड", Other: "अन्य",
};

export default function DocumentsPage() {
  const { language } = useLanguage();
  const local = (en: string, hi: string) => language === "hi" ? hi : en;
  const configuredUploadLimit = Number(process.env.NEXT_PUBLIC_DOCUMENT_MAX_SIZE_MB);
  const uploadLimitMb = Number.isInteger(configuredUploadLimit) && configuredUploadLimit > 0
    ? configuredUploadLimit
    : 10;
  const categoryLabel = (value: string) => language === "hi" ? hindiCategories[value] ?? value : value;
  const [docs, setDocs] = useState<Document[]>([]);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [uploadCategory, setUploadCategory] = useState("Other");
  const [uploadDate, setUploadDate] = useState("");
  const [documentDate, setDocumentDate] = useState("");
  const [downloading, setDownloading] = useState(false);
  const [reviewDirty, setReviewDirty] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<Document | null>(null);
  const [preview, setPreview] = useState<{ id: string; url: string } | null>(null);
  const [previewError, setPreviewError] = useState<{ id: string; message: string } | null>(null);
  const [canEdit, setCanEdit] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const load = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams();
      if (search) query.set("search", search);
      if (category) query.set("category", category);
      setDocs(await apiRequest<Document[]>(`/documents?${query}`));
      setError("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not load documents.");
    } finally {
      setLoading(false);
    }
  }, [search, category]);
  useEffect(() => {
    let active = true;
    const query = new URLSearchParams();
    if (search) query.set("search", search);
    if (category) query.set("category", category);
    apiRequest<Document[]>(`/documents?${query}`)
      .then((documents) => {
        if (active) {
          setDocs(documents);
          setError("");
        }
      })
      .catch((e: unknown) => {
        if (active) setError(e instanceof ApiError ? e.message : "Could not load documents.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [search, category]);
  useEffect(() => {
    apiRequest<Profile[]>("/profiles").then((profiles) => {
      const activeId = window.sessionStorage.getItem("active_patient_profile");
      const active = profiles.find((profile) => profile.id === activeId) ?? profiles.find((profile) => profile.role === "owner");
      setCanEdit(active?.role !== "viewer");
    }).catch((e) => setError(e instanceof ApiError ? e.message : "Could not check profile permissions."));
  }, []);
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;
    if (!selected) return;
    apiFetch(`/documents/${selected.id}/content`)
      .then(async (response) => {
        if (!response.ok) throw new ApiError("This document could not be opened.", response.status);
        return response.blob();
      })
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        if (active) setPreview({ id: selected.id, url: objectUrl });
        else URL.revokeObjectURL(objectUrl);
      })
      .catch((caught: unknown) => {
        if (active) setPreviewError({ id: selected.id, message: caught instanceof Error ? caught.message : "This document could not be opened." });
      });
    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [selected]);

  function upload(file?: File) {
    if (!file) return;
    setBusy(true); setError(""); setProgress(0);
    const body = new FormData(); body.append("file", file); body.append("category", uploadCategory);
    if (uploadDate) body.append("document_date", uploadDate);
    const request = new XMLHttpRequest(); request.open("POST", "/api/documents"); request.withCredentials = true;
    const activeProfile = window.sessionStorage.getItem("active_patient_profile"); if(activeProfile)request.setRequestHeader("X-Patient-Profile",activeProfile);
    request.upload.onprogress = (event) => { if (event.lengthComputable) setProgress(Math.round(event.loaded / event.total * 100)); };
    request.onload = () => { setBusy(false); if (request.status >= 200 && request.status < 300) void load(); else { try { setError(JSON.parse(request.responseText).detail ?? "Upload failed."); } catch { setError("Upload failed. Please retry."); } } };
    request.onerror = () => { setBusy(false); setError("Could not reach the service. Please retry."); };
    request.send(body);
    if (input.current) input.current.value = "";
  }

  async function remove(doc: Document) {
    if (!window.confirm(`Delete ${doc.original_filename}? This cannot be undone.`)) return;
    try { await apiRequest<void>(`/documents/${doc.id}`, { method: "DELETE" }); setSelected(null); await load(); }
    catch (e) { setError(e instanceof ApiError ? e.message : "Delete failed. Please retry."); }
  }
  function openDocument(doc: Document) {
    setDocumentDate(doc.document_date ?? "");
    setSelected(doc);
  }

  function closeDocument() {
    setReviewDirty(false);
    setSelected(null);
  }

  useEffect(() => {
    if (!reviewDirty) return;
    const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [reviewDirty]);

  async function update(doc: Document, patch: { category?: string; document_date?: string | null }) {
    try { const result = await apiRequest<Document>(`/documents/${doc.id}`, { method: "PATCH", body: JSON.stringify(patch) }); const saved = { ...result, can_edit: doc.can_edit }; setDocs(current => current.map(item => item.id === saved.id ? saved : item)); setSelected(saved); }
    catch (e) { setError(e instanceof ApiError ? e.message : "Update failed. Please retry."); }
  }

  async function download(doc: Document) {
    setDownloading(true);
    try {
      const response = await apiFetch(`/documents/${doc.id}/content`);
      if (!response.ok) throw new ApiError("Could not download the document.", response.status);
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement("a");
      link.href = url; link.download = doc.original_filename;
      document.body.appendChild(link); link.click(); link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (e) { setError(e instanceof ApiError ? e.message : "Download failed. Please retry."); }
    finally { setDownloading(false); }
  }

  useEffect(() => {
    const target = new URLSearchParams(window.location.search).get("document");
    const doc = docs.find(item => item.id === target);
    if (doc) queueMicrotask(() => { setDocumentDate(doc.document_date ?? ""); setSelected(doc); });
  }, [docs]);

  return <main className="page-wrap vault-wrap">
    <header className="page-heading"><p className="eyebrow">{local("Your private records", "आपके निजी रिकॉर्ड")}</p><h1>{local("Medical document vault", "चिकित्सा दस्तावेज़ संग्रह")}</h1><p>{local("Keep prescriptions, reports, and summaries together. Files are private to your account.", "नुस्खे, रिपोर्ट और सारांश एक जगह रखें। फ़ाइलें आपके खाते में रहती हैं।")}</p></header>
    {error && <p className="form-error" role="alert">{error} <button type="button" className="text-button" onClick={() => void load()}>Retry</button></p>}
    {canEdit ? <section className="vault-upload" onDragOver={e => e.preventDefault()} onDrop={e => { e.preventDefault(); upload(e.dataTransfer.files[0]); }}>
      <span className="upload-icon" aria-hidden="true">↥</span><h2>{local("Add a document", "दस्तावेज़ जोड़ें")}</h2><p>{local(`PDF, JPG, or PNG · up to ${uploadLimitMb} MB`, `PDF, JPG या PNG · अधिकतम ${uploadLimitMb} MB`)}</p>
      <div className="form-row">
        <div className="field"><label htmlFor="upload-category">{local("Category", "श्रेणी")}</label><select id="upload-category" value={uploadCategory} onChange={e => setUploadCategory(e.target.value)}>{categories.map(item => <option key={item} value={item}>{categoryLabel(item)}</option>)}</select></div>
        <div className="field"><label htmlFor="upload-date">{local("Document date (optional)", "दस्तावेज़ की तारीख (वैकल्पिक)")}</label><input id="upload-date" type="date" value={uploadDate} onChange={e => setUploadDate(e.target.value)}/></div>
      </div>
      <input ref={input} hidden type="file" accept="application/pdf,image/jpeg,image/png" onChange={e => upload(e.target.files?.[0])}/>
      <button type="button" className="button" disabled={busy} onClick={() => input.current?.click()}>{busy ? local("Uploading…", "अपलोड हो रहा है…") : local("Choose a file", "फ़ाइल चुनें")}</button>
      {busy && <progress className="upload-progress" value={progress} max={100} aria-label="Upload progress"/>}
    </section> : <p className="verification-note">{local("This profile is read-only for your account. You can view and download its records.", "इस खाते से प्रोफ़ाइल केवल देखी जा सकती है। आप इसके रिकॉर्ड देख और डाउनलोड कर सकते हैं।")}</p>}
    <section className="vault-list"><div className="vault-toolbar"><div><h2>{local("Your documents", "आपके दस्तावेज़")}</h2><p>{docs.length} {language === "hi" ? "रिकॉर्ड" : docs.length === 1 ? "record" : "records"}</p></div><div className="vault-filters"><input aria-label={local("Search documents", "दस्तावेज़ खोजें")} placeholder={local("Search filename", "फ़ाइल का नाम खोजें")} value={search} onChange={e => { setLoading(true); setSearch(e.target.value); }}/><select aria-label={local("Filter by category", "श्रेणी से छाँटें")} value={category} onChange={e => { setLoading(true); setCategory(e.target.value); }}><option value="">{local("All categories", "सभी श्रेणियाँ")}</option>{categories.map(item => <option key={item} value={item}>{categoryLabel(item)}</option>)}</select></div></div>
      {loading ? <p className="loading" role="status">Loading documents…</p> : docs.length === 0 ? <div className="empty-state"><strong>{error ? "Documents could not be loaded" : "Your vault is ready"}</strong><p>{error ? "Retry the request, or upload a document to begin." : "Upload your first medical record to see it here."}</p>{error && <button type="button" className="button button-secondary button-small" onClick={() => void load()}>Retry</button>}</div> : <div className="document-grid">{docs.map(doc => <article className="document-card" key={doc.id}><button type="button" className="document-open" onClick={() => openDocument(doc)}><span className="document-mark">{doc.file_format.toUpperCase()}</span><strong>{doc.original_filename}</strong><small>{doc.category} · {(doc.file_size / 1024 / 1024).toFixed(2)} MB</small></button><button type="button" className="text-button" onClick={() => openDocument(doc)}>Details</button></article>)}</div>}
    </section>
    {selected && <DocumentSheet onDismiss={closeDocument} canDismiss={() => !reviewDirty || window.confirm(local("Discard unsaved extraction changes?", "बिना सहेजे गए निष्कर्षण परिवर्तन हटाएँ?"))}>
      <header className="sheet-content-header"><div><p className="eyebrow">{local("Document details", "दस्तावेज़ का विवरण")}</p><h2>{selected.original_filename}</h2></div></header>
      <div className="field"><label htmlFor="doc-category">{local("Category", "श्रेणी")}</label><select id="doc-category" disabled={!selected.can_edit} value={selected.category} onChange={e => void update(selected, { category: e.target.value })}>{categories.map(item => <option key={item} value={item}>{categoryLabel(item)}</option>)}</select></div>
      <div className="field"><label htmlFor="doc-date">{local("Document date", "दस्तावेज़ की तारीख")}</label><input id="doc-date" type="date" value={documentDate} disabled={!selected.can_edit} onChange={e => setDocumentDate(e.target.value)}/>
        {selected.can_edit && documentDate !== (selected.document_date ?? "") && <button type="button" className="button button-small" onClick={() => void update(selected, { document_date: documentDate || null })}>{local("Save date", "तारीख सहेजें")}</button>}
      </div>
      <button type="button" className="button button-secondary" disabled={downloading} onClick={() => void download(selected)}>{downloading ? local("Downloading…", "डाउनलोड हो रहा है…") : local("Download document", "दस्तावेज़ डाउनलोड करें")}</button>
      <p className="field-hint">{local("Uploaded", "अपलोड की तारीख")} {new Date(selected.created_at).toLocaleDateString(language === "hi" ? "hi-IN" : "en-IN")} · {local("Processing", "प्रक्रिया")}: {selected.processing_status}</p>
      {preview?.id === selected.id ? (
        selected.file_format.toLowerCase() === "pdf" ? (
          <iframe className="document-preview" title={`Preview ${selected.original_filename}`} src={preview.url} />
        ) : (
          <Image unoptimized width={1200} height={800} className="document-preview document-image-preview" src={preview.url} alt={`Preview of ${selected.original_filename}`} />
        )
      ) : (
        <p className={previewError?.id === selected.id ? "form-error" : "loading"} role={previewError?.id === selected.id ? "alert" : "status"}>
          {previewError?.id === selected.id ? previewError.message : "Loading document preview…"}
        </p>
      )}
      <ExtractionReview key={selected.id} documentId={selected.id} canEdit={selected.can_edit} processingStatus={selected.processing_status} onChanged={() => void load()} onDirtyChange={setReviewDirty} />
      {selected.can_edit && <button className="button button-danger" onClick={() => void remove(selected)}>Delete document</button>}
    </DocumentSheet>}
  </main>;
}
