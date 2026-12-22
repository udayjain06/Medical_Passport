"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { isProfileComplete } from "@/lib/profile-completion";

type User = { email: string };
type Contact = { id: string; full_name: string; phone_number: string; relationship_label: string | null };
type Profile = {
  full_name: string;
  blood_group: string | null;
  phone_number: string | null;
  known_allergies: string | null;
  major_conditions: string | null;
  current_medications: string | null;
  emergency_contacts: Contact[];
  verification_status: "patient_reported";
};
type Document = { id: string };
type TimelineEvent = { id: string };
type EmergencyShare = { expires_at: string; revoked: boolean };
type Checklist = {
  profile: boolean;
  document: boolean;
  confirmedFact: boolean;
  emergencyCard: boolean;
};

function shown(value: string | null | undefined, language: "en" | "hi"): string {
  return value?.trim() ? value : language === "hi" ? "दर्ज नहीं" : "Not recorded";
}

function isCurrentShare(share: EmergencyShare): boolean {
  const expiry = share.expires_at;
  const utcExpiry = /(?:Z|[+-]\d{2}:\d{2})$/i.test(expiry) ? expiry : `${expiry}Z`;
  return !share.revoked && Date.parse(utcExpiry) > Date.now();
}

export default function DashboardPage() {
  const { language, t } = useLanguage();
  const local = (en: string, hi: string) => language === "hi" ? hi : en;
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [checklist, setChecklist] = useState<Checklist | null>(null);
  const [checklistLoading, setChecklistLoading] = useState(true);
  const [checklistError, setChecklistError] = useState("");
  const checklistController = useRef<AbortController | null>(null);

  const loadChecklist = useCallback(async (patientProfile: Profile, signal?: AbortSignal) => {
    const requestSignal = signal ?? checklistController.current?.signal;
    setChecklistLoading(true);
    setChecklistError("");
    try {
      const [documents, confirmedFacts, shares] = await Promise.all([
        apiRequest<Document[]>("/documents", { signal: requestSignal }),
        apiRequest<TimelineEvent[]>("/timeline?verification_status=confirmed", { signal: requestSignal }),
        apiRequest<EmergencyShare[]>("/emergency/shares", { signal: requestSignal }),
      ]);
      const hasPatientDetails = isProfileComplete(patientProfile);
      const hasEmergencyCard = shares.some(isCurrentShare);
      setChecklist({
        profile: hasPatientDetails,
        document: documents.length > 0,
        confirmedFact: confirmedFacts.length > 0,
        emergencyCard: hasEmergencyCard,
      });
    } catch (caught) {
      if (!requestSignal?.aborted) {
        setChecklistError(caught instanceof ApiError ? caught.message : t("firstRunError"));
      }
    } finally {
      if (!requestSignal?.aborted) setChecklistLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const controller = new AbortController();
    checklistController.current = controller;
    let active = true;
    Promise.all([
      apiRequest<User>("/auth/me", { signal: controller.signal }),
      apiRequest<Profile>("/profile", { signal: controller.signal }),
    ])
      .then(([auth, patientProfile]) => {
        if (!active) return;
        setUser(auth);
        setProfile(patientProfile);
        void loadChecklist(patientProfile, controller.signal);
      })
      .catch((caught: unknown) => {
        if (active && !controller.signal.aborted) {
          setError(caught instanceof ApiError ? caught.message : "Could not load your profile.");
        }
      });
    return () => {
      active = false;
      controller.abort();
      if (checklistController.current === controller) checklistController.current = null;
    };
  }, [loadChecklist]);

  const items = profile && checklist ? [
    { id: "profile", title: t("firstRunProfile"), hint: t("firstRunProfileHint"), done: checklist.profile, href: "/profile", action: t("navProfile") },
    { id: "document", title: t("firstRunUpload"), hint: t("firstRunUploadHint"), done: checklist.document, href: "/documents", action: t("navDocuments") },
    { id: "facts", title: t("firstRunReview"), hint: t("firstRunReviewHint"), done: checklist.confirmedFact, href: "/timeline", action: t("navTimeline") },
    { id: "emergency", title: t("firstRunEmergency"), hint: t("firstRunEmergencyHint"), done: checklist.emergencyCard, href: "/emergency", action: t("navEmergency") },
  ] : [];

  return (
    <main className="page-wrap">
      <section className="welcome-panel panel">
        <p className="eyebrow">{local("Your private health space", "आपकी निजी स्वास्थ्य जानकारी")}</p>
        <h1>{profile ? `${local("Welcome", "स्वागत है")}, ${profile.full_name}` : local("Your health information, in one place.", "आपकी स्वास्थ्य जानकारी, एक जगह।")}</h1>
        <p>
          {user ? `${local("Signed in as", "खाता")} ${user.email}.` : local("Loading your account…", "खाता लोड हो रहा है…")} {local("Review your profile and keep the details you have recorded up to date.", "अपनी प्रोफ़ाइल और दर्ज विवरण अद्यतन रखें।")}
        </p>
      </section>
      {error && <p className="form-error" role="alert">{error}</p>}
      {!profile && !error && <p className="loading" role="status">Loading your profile…</p>}

      {profile && (
        <>
          <section className="panel first-run-panel" aria-labelledby="first-run-heading">
            <h2 id="first-run-heading">{t("firstRunTitle")}</h2>
            <p>{t("firstRunIntro")}</p>
            {!isProfileComplete(profile) && (
              <p><Link className="panel-link" href="/profile">{local("Complete your required profile details", "अपनी आवश्यक प्रोफ़ाइल जानकारी पूरी करें")} →</Link></p>
            )}
            {checklistLoading && <p role="status">{t("firstRunLoading")}</p>}
            {checklistError && (
              <p className="form-error" role="alert">
                {checklistError} <button className="text-button" type="button" onClick={() => void loadChecklist(profile)}>{t("firstRunRetry")}</button>
              </p>
            )}
            {checklist && (
              <ol className="first-run-list">
                {items.map((item, index) => (
                  <li key={item.id}>
                    <span className={item.done ? "first-run-number is-done" : "first-run-number"} aria-hidden="true">
                      {item.done ? "✓" : index + 1}
                    </span>
                    <div>
                      <h3>{item.title}</h3>
                      <p>{item.hint}</p>
                      <span className={item.done ? "first-run-status is-done" : "first-run-status"}>
                        {item.done ? t("firstRunComplete") : t("firstRunNotStarted")}
                      </span>
                    </div>
                    <Link className="button button-secondary button-small" href={item.href}>{item.action}</Link>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <div className="dashboard-grid" style={{ marginTop: 18 }}>
            <section className="panel" aria-labelledby="profile-summary-heading">
              <div className="dashboard-panel-heading">
                <h2 id="profile-summary-heading">{local("Patient profile", "रोगी की प्रोफ़ाइल")}</h2>
                <span className="status-pill">{local("Patient-reported", "रोगी द्वारा दर्ज")}</span>
              </div>
              <div className="profile-detail-list">
                <div><span className="detail-label">{local("Blood group", "रक्त समूह")}</span><span className="detail-value">{shown(profile.blood_group, language)}</span></div>
                <div><span className="detail-label">{local("Contact number", "संपर्क नंबर")}</span><span className="detail-value">{shown(profile.phone_number, language)}</span></div>
                <div><span className="detail-label">{local("Known allergies", "ज्ञात एलर्जी")}</span><span className="detail-value">{shown(profile.known_allergies, language)}</span></div>
                <div><span className="detail-label">{local("Major conditions", "प्रमुख चिकित्सा स्थितियाँ")}</span><span className="detail-value">{shown(profile.major_conditions, language)}</span></div>
                <div><span className="detail-label">{local("Current medications", "वर्तमान दवाएँ")}</span><span className="detail-value">{shown(profile.current_medications, language)}</span></div>
              </div>
              <p className="verification-note">{local("These details were entered by you. They have not been clinically verified. “Not recorded” does not mean none.", "ये विवरण आपके द्वारा दर्ज हैं और चिकित्सकीय रूप से सत्यापित नहीं हैं। ‘दर्ज नहीं’ का अर्थ ‘कोई नहीं’ नहीं है।")}</p>
              <Link className="panel-link" href="/profile">{local("Review or edit profile", "प्रोफ़ाइल देखें या बदलें")} <span aria-hidden="true">→</span></Link>
            </section>
            <section className="panel" aria-labelledby="records-heading">
              <h2 id="records-heading">{local("Medical records", "चिकित्सा रिकॉर्ड")}</h2>
              <div className="empty-state">
                <strong>{local("Your private document vault", "आपका निजी दस्तावेज़ संग्रह")}</strong>
                <p>{local("Upload reports and prescriptions, review extracted text, and confirm events for your timeline.", "रिपोर्ट और नुस्खे अपलोड करें, निकाला गया पाठ जाँचें और समयरेखा के लिए घटनाओं की पुष्टि करें।")}</p>
                <Link className="panel-link" href="/documents">{local("Open document vault", "दस्तावेज़ संग्रह खोलें")} <span aria-hidden="true">→</span></Link>
              </div>
            </section>
            <section className="panel" aria-labelledby="contacts-heading">
              <h2 id="contacts-heading">{local("Emergency contacts", "आपातकालीन संपर्क")}</h2>
              {profile.emergency_contacts.length ? (
                <div className="profile-detail-list">
                  {profile.emergency_contacts.map((contact) => (
                    <div key={contact.id}>
                      <span className="detail-label">{contact.relationship_label || local("Contact", "संपर्क")}</span>
                      <span className="detail-value">{contact.full_name}<br />{contact.phone_number}</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty-state"><strong>{local("No contact recorded.", "कोई संपर्क दर्ज नहीं है।")}</strong><p>{local("Add an emergency contact in your profile if you have one to share.", "उपलब्ध हो तो प्रोफ़ाइल में आपातकालीन संपर्क जोड़ें।")}</p></div>
              )}
            </section>
            <section className="panel" aria-labelledby="sharing-heading">
              <h2 id="sharing-heading">{local("Emergency sharing", "आपातकालीन साझा विवरण")}</h2>
              <div className="empty-state">
                <strong>{local("Share only what you choose", "केवल चुने हुए विवरण साझा करें")}</strong>
                <p>{local("Create an expiring QR code for selected emergency details.", "चुने हुए आपातकालीन विवरण के लिए समयबद्ध QR कोड बनाएँ।")}</p>
                <Link className="panel-link" href="/emergency">{local("Manage emergency access", "आपातकालीन विवरण प्रबंधित करें")} <span aria-hidden="true">→</span></Link>
              </div>
            </section>
          </div>
        </>
      )}
    </main>
  );
}
