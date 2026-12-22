"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState, type FormEvent } from "react";
import { apiRequest } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";

type Event = {
  id: string;
  title: string;
  category: string;
  event_date: string | null;
  summary: string | null;
  source_document_id: string | null;
  source_extraction_id: string | null;
  source_candidate_id: string | null;
  source_document_filename: string | null;
  source_document_checksum: string | null;
  source_page: number | null;
  provenance: string;
  verification_status: string;
  conflict_group: string | null;
  uncertainty_note: string | null;
  can_edit: boolean;
};
type Document = { id: string; original_filename: string };
type Profile = { id: string; role: string };
type Draft = {
  title: string;
  category: string;
  event_date: string;
  summary: string;
  verification_status: string;
  conflict_group: string;
  uncertainty_note: string;
};

const categories = ["Consultation", "Diagnosis", "Prescription", "Lab test", "Surgery", "Admission", "Discharge", "Allergy", "Vaccination", "Medical observation", "Follow-up"];
const emptyDraft: Draft = { title: "", category: "Medical observation", event_date: "", summary: "", verification_status: "patient_entered", conflict_group: "", uncertainty_note: "" };

export default function TimelineManager() {
  const { language, t } = useLanguage();
  const [events, setEvents] = useState<Event[]>([]);
  const [documents, setDocuments] = useState<Document[]>([]);
  const [canEdit, setCanEdit] = useState(true);
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState("newest");
  const [category, setCategory] = useState("");
  const [source, setSource] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [status, setStatus] = useState("");
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const [editing, setEditing] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const saveInProgress = useRef(false);
  const loadSequence = useRef(0);
  const categoryLabel = (value: string) => language === "hi" ? ({
    Consultation: "परामर्श", Diagnosis: "निदान", Prescription: "नुस्खा", "Lab test": "लैब जाँच", Surgery: "शल्यक्रिया", Admission: "प्रवेश", Discharge: "छुट्टी", Allergy: "एलर्जी", Vaccination: "टीकाकरण", "Medical observation": "चिकित्सा अवलोकन", "Follow-up": "अनुवर्ती जाँच",
  } as Record<string, string>)[value] ?? value : value;
  const statusLabel = (value: string) => language === "hi" ? ({ patient_entered: "रोगी द्वारा दर्ज", confirmed: "पुष्टि की गई", uncertain: "अनिश्चित", conflict: "विरोधी" } as Record<string, string>)[value] ?? value : value.replaceAll("_", " ");

  const load = useCallback(async () => {
    const sequence = ++loadSequence.current;
    setLoading(true);
    const query = new URLSearchParams({ sort });
    if (search) query.set("search", search);
    if (category) query.set("category", category);
    if (source) query.set("source_document_id", source);
    if (dateFrom) query.set("date_from", dateFrom);
    if (dateTo) query.set("date_to", dateTo);
    if (status) query.set("verification_status", status);
    try {
      const result = await apiRequest<Event[]>(`/timeline?${query}`);
      if (sequence === loadSequence.current) { setEvents(result); setError(""); }
    } catch (caught) {
      if (sequence === loadSequence.current) setError(caught instanceof Error ? caught.message : "Could not load timeline");
    } finally {
      if (sequence === loadSequence.current) setLoading(false);
    }
  }, [category, dateFrom, dateTo, search, sort, source, status]);

  useEffect(() => {
    const frame = window.requestAnimationFrame(() => void load());
    return () => window.cancelAnimationFrame(frame);
  }, [load]);
  useEffect(() => {
    apiRequest<Document[]>("/documents")
      .then(setDocuments)
      .catch((caught) => setError(caught instanceof Error ? caught.message : "Could not load source documents"));
  }, []);
  useEffect(() => {
    apiRequest<Profile[]>("/profiles").then((profiles) => {
      const activeId = window.sessionStorage.getItem("active_patient_profile");
      const active = profiles.find((profile) => profile.id === activeId) ?? profiles.find((profile) => profile.role === "owner");
      setCanEdit(active?.role !== "viewer");
    }).catch((caught) => setError(caught instanceof Error ? caught.message : "Could not check profile permissions"));
  }, []);

  function beginEdit(event: Event) {
    setEditing(event.id);
    setDraft({
      title: event.title,
      category: event.category,
      event_date: event.event_date ?? "",
      summary: event.summary ?? "",
      verification_status: event.verification_status,
      conflict_group: event.conflict_group ?? "",
      uncertainty_note: event.uncertainty_note ?? "",
    });
    setError("");
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saveInProgress.current) return;
    saveInProgress.current = true;
    setSaving(true);
    setError(""); setSuccess("");
    const payload = {
      ...draft,
      event_date: draft.event_date || null,
      summary: draft.summary || null,
      conflict_group: draft.conflict_group || null,
      uncertainty_note: draft.uncertainty_note || null,
    };
    try {
      await apiRequest(editing ? `/timeline/${editing}` : "/timeline", {
        method: editing ? "PUT" : "POST",
        body: JSON.stringify(payload),
      });
      setDraft(emptyDraft); setEditing(null); setSuccess(editing ? "Event updated." : "Event added.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not save event");
    } finally {
      saveInProgress.current = false;
      setSaving(false);
    }
  }

  async function remove(event: Event) {
    if (!window.confirm(`Delete “${event.title}” from this timeline?`)) return;
    setError(""); setSuccess("");
    try {
      await apiRequest(`/timeline/${event.id}`, { method: "DELETE" });
      setSuccess("Timeline event deleted.");
      await load();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete event");
    }
  }

  return <main className="page-wrap">
    <header className="page-heading"><p className="eyebrow">{t("timelineEyebrow")}</p><h1>{t("timelineTitle")}</h1><p>{t("timelineIntro")}</p></header>
    {canEdit ? <section className="panel">
      <h2>{editing ? t("editTimeline") : t("addPatientEvent")}</h2>
      <form className="form-grid" onSubmit={(event) => void save(event)}>
        <label className="field">{t("eventTitle")}<input required maxLength={200} value={draft.title} onChange={(event) => setDraft({ ...draft, title: event.target.value })} /></label>
        <label className="field">{t("category")}<select aria-label={t("category")} value={draft.category} onChange={(event) => setDraft({ ...draft, category: event.target.value })}>{categories.map((item) => <option key={item} value={item}>{categoryLabel(item)}</option>)}</select></label>
        <label className="field">{t("eventDate")}<input type="date" value={draft.event_date} onChange={(event) => setDraft({ ...draft, event_date: event.target.value })} /></label>
        <label className="field">{t("note")}<textarea maxLength={5000} value={draft.summary} onChange={(event) => setDraft({ ...draft, summary: event.target.value })} /></label>
        <label className="field">{t("reviewStatus")}<select aria-label={t("reviewStatus")} value={draft.verification_status} onChange={(event) => setDraft({ ...draft, verification_status: event.target.value })}><option value="patient_entered">{t("patientEntered")}</option>{editing && events.find(item => item.id === editing)?.provenance !== "patient_entered" && <option value="confirmed">{t("confirmed")}</option>}<option value="uncertain">{t("uncertain")}</option><option value="conflict">{t("conflicting")}</option></select></label>
        {draft.verification_status === "conflict" && <label className="field">Conflict group<input required maxLength={80} placeholder="For example: medication-dose-review" value={draft.conflict_group} onChange={(event) => setDraft({ ...draft, conflict_group: event.target.value })} /></label>}
        {draft.verification_status === "uncertain" && <label className="field">Why is this uncertain?<textarea required maxLength={1000} value={draft.uncertainty_note} onChange={(event) => setDraft({ ...draft, uncertainty_note: event.target.value })} /></label>}
        <div className="form-actions"><button className="button" disabled={saving}>{saving ? t("working") : editing ? t("saveChanges") : t("addEvent")}</button>{editing && <button type="button" className="button button-secondary" disabled={saving} onClick={() => { setEditing(null); setDraft(emptyDraft); }}>{t("cancelEdit")}</button>}</div>
      </form>
  </section> : <p className="verification-note">{language === "hi" ? "यह प्रोफ़ाइल आपके खाते के लिए केवल-पठन है। आप इसकी समयरेखा देख सकते हैं।" : "This profile is read-only for your account. You can review its timeline entries."}</p>}
    <section className="panel" aria-label="Timeline filters">
      <h2>{t("findEvents")}</h2>
      <div className="timeline-tools">
        <input aria-label={t("searchTimeline")} placeholder={t("searchTimeline")} value={search} onChange={(event) => setSearch(event.target.value)} />
        <select aria-label={t("category")} value={category} onChange={(event) => setCategory(event.target.value)}><option value="">{t("allCategories")}</option>{categories.map((item) => <option key={item} value={item}>{categoryLabel(item)}</option>)}</select>
        <select aria-label={t("allSources")} value={source} onChange={(event) => setSource(event.target.value)}><option value="">{t("allSources")}</option>{documents.map((document) => <option key={document.id} value={document.id}>{document.original_filename}</option>)}</select>
        <label>{t("from")}<input aria-label={t("from")} type="date" value={dateFrom} onChange={(event) => setDateFrom(event.target.value)} /></label>
        <label>{t("through")}<input aria-label={t("through")} type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)} /></label>
        <select aria-label={t("reviewStatus")} value={status} onChange={(event) => setStatus(event.target.value)}><option value="">{t("allReviewStates")}</option><option value="patient_entered">{t("patientEntered")}</option><option value="confirmed">{t("confirmed")}</option><option value="uncertain">{t("uncertain")}</option><option value="conflict">{t("conflict")}</option></select>
        <select aria-label={language === "hi" ? "समयरेखा क्रम" : "Sort timeline"} value={sort} onChange={(event) => setSort(event.target.value)}><option value="newest">{t("newest")}</option><option value="oldest">{t("oldest")}</option></select>
      </div>
    </section>
    {error && <p className="form-error" role="alert">{error}<button className="button button-secondary button-small" onClick={() => void load()}>Retry</button></p>}
    {success && <p className="form-success" role="status">{success}</p>}
    {loading ? <p role="status" className="loading">{language === "hi" ? "समयरेखा लोड हो रही है…" : "Loading timeline…"}</p> : events.length === 0 ? <div className="empty-state"><strong>{t("noTimelineMatches")}</strong><p>{t("confirmReviewed")}</p></div> : <div className="timeline-list">{events.map((item) => <article className="timeline-item" key={item.id}>
      <time>{item.event_date || (language === "hi" ? "तारीख दर्ज नहीं" : "Date not recorded")}</time><div><h2>{item.title}</h2><p>{item.summary}</p><span className="status-pill">{statusLabel(item.verification_status)}</span>
        {item.uncertainty_note && <p>Uncertainty: {item.uncertainty_note}</p>}{item.conflict_group && <p>Conflict group: {item.conflict_group}</p>}
        {item.source_document_id && <p><Link href={`/documents?document=${item.source_document_id}`}>Open source document{item.source_page ? ` · page ${item.source_page}` : ""}</Link></p>}
        {!item.source_document_id && item.source_document_filename && <p>Source retained after document removal: {item.source_document_filename}{item.source_document_checksum ? ` · SHA-256 ${item.source_document_checksum}` : ""}</p>}
        {item.source_extraction_id && <details><summary>{language === "hi" ? "स्रोत विवरण" : "Source identifiers"}</summary><p>Extraction run {item.source_extraction_id} · candidate {item.source_candidate_id}</p></details>}
        {item.can_edit && <div className="form-actions"><button className="button button-secondary button-small" onClick={() => beginEdit(item)}>{t("edit")}</button><button className="button button-secondary button-small" onClick={() => void remove(item)}>{t("delete")}</button></div>}
      </div></article>)}</div>}
  </main>;
}
