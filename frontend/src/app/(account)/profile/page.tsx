"use client";

import type { FormEvent } from "react";
import { useEffect, useState } from "react";
import { apiRequest, ApiError } from "@/lib/api";
import { useLanguage } from "@/lib/i18n";
import { bloodGroups, isProfileComplete } from "@/lib/profile-completion";

type Contact = { full_name: string; phone_number: string; relationship_label: string };
type ProfileForm = {
  full_name: string;
  date_of_birth: string;
  blood_group: string;
  phone_number: string;
  known_allergies: string;
  major_conditions: string;
  current_medications: string;
  emergency_contacts: Contact[];
};
type ProfileResponse = Omit<ProfileForm, "date_of_birth" | "blood_group" | "phone_number" | "known_allergies" | "major_conditions" | "current_medications" | "emergency_contacts"> & {
  date_of_birth: string | null;
  blood_group: string | null;
  phone_number: string | null;
  known_allergies: string | null;
  major_conditions: string | null;
  current_medications: string | null;
  emergency_contacts: Array<Contact & { id: string }>;
};

const blankContact: Contact = { full_name: "", phone_number: "", relationship_label: "" };
const blankForm: ProfileForm = {
  full_name: "", date_of_birth: "", blood_group: "", phone_number: "", known_allergies: "",
  major_conditions: "", current_medications: "", emergency_contacts: [blankContact],
};

function contactsFrom(profile: ProfileResponse): Contact[] {
  return profile.emergency_contacts.length
    ? profile.emergency_contacts.map(({ full_name, phone_number, relationship_label }) => ({
        full_name, phone_number, relationship_label: relationship_label ?? "",
      }))
    : [{ ...blankContact }];
}

export default function ProfilePage() {
  const { language } = useLanguage();
  const local = (en: string, hi: string) => language === "hi" ? hi : en;
  const [form, setForm] = useState<ProfileForm>(blankForm);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    let active = true;
    apiRequest<ProfileResponse>("/profile")
      .then((profile) => {
        if (!active) return;
        setForm({
          full_name: profile.full_name ?? "", date_of_birth: profile.date_of_birth ?? "",
          blood_group: profile.blood_group ?? "", phone_number: profile.phone_number ?? "",
          known_allergies: profile.known_allergies ?? "", major_conditions: profile.major_conditions ?? "",
          current_medications: profile.current_medications ?? "",
          emergency_contacts: contactsFrom(profile),
        });
      })
      .catch((caught: unknown) => {
        if (active && !(caught instanceof ApiError && caught.status === 404)) {
          setError(caught instanceof ApiError ? caught.message : "Could not load your profile.");
        }
      })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  function update<K extends keyof ProfileForm>(key: K, value: ProfileForm[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  function updateContact(index: number, patch: Partial<Contact>) {
    setForm((current) => ({ ...current, emergency_contacts: current.emergency_contacts.map(
      (contact, i) => i === index ? { ...contact, ...patch } : contact,
    ) }));
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSuccess("");
    if (!isProfileComplete(form)) {
      setError(local(
        "Answer the blood group and allergy questions and add at least one contact name and phone number.",
        "रक्त समूह और एलर्जी की जानकारी दें और कम से कम एक संपर्क का नाम और फ़ोन नंबर जोड़ें।",
      ));
      return;
    }
    if (form.emergency_contacts.some((contact) =>
      Boolean(contact.full_name.trim()) !== Boolean(contact.phone_number.trim())
      || (!contact.full_name.trim() && Boolean(contact.relationship_label.trim())))) {
      setError(local("Enter both a contact name and phone number, or leave both blank.", "संपर्क का नाम और फ़ोन नंबर दोनों भरें या दोनों खाली छोड़ें।"));
      return;
    }
    setBusy(true);
    const emergencyContacts = form.emergency_contacts.filter((contact) => contact.full_name.trim()).map((contact) => ({
      full_name: contact.full_name.trim(), phone_number: contact.phone_number.trim(),
      relationship_label: contact.relationship_label.trim() || null,
    }));
    try {
      const saved = await apiRequest<ProfileResponse>("/profile", {
        method: "PUT",
        body: JSON.stringify({
          ...form, date_of_birth: form.date_of_birth || null, blood_group: form.blood_group || null,
          phone_number: form.phone_number.trim() || null, known_allergies: form.known_allergies.trim() || null,
          major_conditions: form.major_conditions.trim() || null, current_medications: form.current_medications.trim() || null,
          emergency_contacts: emergencyContacts,
        }),
      });
      setForm((current) => ({
        ...current, full_name: saved.full_name, known_allergies: saved.known_allergies ?? "",
        emergency_contacts: contactsFrom(saved),
      }));
      setSuccess(local("Profile saved.", "प्रोफ़ाइल सहेजी गई।"));
    } catch (caught) {
      setError(caught instanceof ApiError ? caught.message : "Could not save your profile.");
    } finally {
      setBusy(false);
    }
  }

  return <main className="page-wrap">
    <div className="page-heading"><p className="eyebrow">{local("Your information", "आपकी जानकारी")}</p><h1>{local("Patient profile", "रोगी की प्रोफ़ाइल")}</h1><p>{local("Blood group, an allergy answer, and at least one emergency contact are required. Use “Unknown” or “Not sure” when appropriate.", "रक्त समूह, एलर्जी का उत्तर और कम से कम एक आपातकालीन संपर्क आवश्यक हैं। उचित होने पर “अज्ञात” या “पता नहीं” चुनें।")}</p></div>
    {loading ? <p className="loading" role="status">{local("Loading profile…", "प्रोफ़ाइल लोड हो रही है…")}</p> : <div className="profile-layout">
      <form className="panel profile-form" onSubmit={save}>
        {!isProfileComplete(form) && <p className="field-hint" role="note">{local("Complete the required profile details before saving.", "सहेजने से पहले आवश्यक प्रोफ़ाइल विवरण भरें।")}</p>}
        <section className="form-section"><h2>{local("About you", "आपके बारे में")}</h2><div className="form-grid">
          <div className="field"><label htmlFor="profile-name">{local("Full name", "पूरा नाम")}</label><input id="profile-name" required maxLength={120} value={form.full_name} onChange={(event) => update("full_name", event.target.value)} /></div>
          <div className="form-row">
            <div className="field"><label htmlFor="date-of-birth">{local("Date of birth", "जन्म तिथि")}</label><input id="date-of-birth" type="date" value={form.date_of_birth} onChange={(event) => update("date_of_birth", event.target.value)} /></div>
            <div className="field"><label htmlFor="blood-group">{local("Blood group (required)", "रक्त समूह (आवश्यक)")}</label><select id="blood-group" required value={form.blood_group} onChange={(event) => update("blood_group", event.target.value)}><option value="">{local("Select blood group", "रक्त समूह चुनें")}</option>{bloodGroups.map((group) => <option key={group} value={group}>{group === "Unknown" ? local("Unknown", "अज्ञात") : group}</option>)}</select></div>
          </div>
          <div className="field"><label htmlFor="phone-number">{local("Contact number", "संपर्क नंबर")}</label><input id="phone-number" type="tel" autoComplete="tel" maxLength={32} placeholder="+91 …" value={form.phone_number} onChange={(event) => update("phone_number", event.target.value)} /></div>
        </div></section>
        <section className="form-section"><h2>{local("Medical information", "चिकित्सा जानकारी")}</h2><div className="form-grid">
          <div className="field"><label htmlFor="allergies">{local("Allergies (required)", "एलर्जी (आवश्यक)")}</label><textarea id="allergies" required maxLength={4000} placeholder={local("Enter known allergies or choose an answer below.", "ज्ञात एलर्जी दर्ज करें या नीचे उत्तर चुनें।")} value={form.known_allergies} onChange={(event) => update("known_allergies", event.target.value)} /><div><button type="button" className="button button-secondary" onClick={() => update("known_allergies", "No known allergies")}>{local("No known allergies", "कोई ज्ञात एलर्जी नहीं")}</button> <button type="button" className="button button-secondary" onClick={() => update("known_allergies", "Not sure")}>{local("Not sure", "पता नहीं")}</button></div><span className="field-hint">{local("A blank or unknown value does not mean you have no allergies.", "खाली या अज्ञात होने का अर्थ एलर्जी न होना नहीं है।")}</span></div>
          <div className="field"><label htmlFor="conditions">{local("Major medical conditions", "प्रमुख चिकित्सा स्थितियाँ")}</label><textarea id="conditions" maxLength={4000} placeholder={local("Leave blank if this has not been recorded.", "जानकारी दर्ज नहीं है तो खाली छोड़ें।")} value={form.major_conditions} onChange={(event) => update("major_conditions", event.target.value)} /></div>
          <div className="field"><label htmlFor="medications">{local("Current medications", "वर्तमान दवाएँ")}</label><textarea id="medications" maxLength={4000} placeholder={local("Enter the instructions as given to you.", "आपको दिए गए निर्देश दर्ज करें।")} value={form.current_medications} onChange={(event) => update("current_medications", event.target.value)} /><span className="field-hint">{local("This profile does not change or verify medication instructions.", "यह प्रोफ़ाइल दवा के निर्देशों को बदलती या सत्यापित नहीं करती।")}</span></div>
        </div></section>
        <section className="form-section"><h2>{local("Emergency contacts", "आपातकालीन संपर्क")}</h2><p className="field-hint">{local("Add at least one contact with a name and phone number.", "नाम और फ़ोन नंबर के साथ कम से कम एक संपर्क जोड़ें।")}</p><div className="form-grid">
          {form.emergency_contacts.map((contact, index) => {
            const suffix = index ? `-${index + 1}` : "";
            return <fieldset className="form-grid" key={index}><legend>{local("Contact", "संपर्क")} {index + 1}</legend>
              <div className="field"><label htmlFor={`contact-name${suffix}`}>{local("Contact name", "संपर्क का नाम")}</label><input id={`contact-name${suffix}`} autoComplete="off" maxLength={120} value={contact.full_name} onChange={(event) => updateContact(index, { full_name: event.target.value })} /></div>
              <div className="form-row">
                <div className="field"><label htmlFor={`contact-phone${suffix}`}>{local("Contact phone", "संपर्क का फ़ोन")}</label><input id={`contact-phone${suffix}`} type="tel" maxLength={32} placeholder="+91 …" value={contact.phone_number} onChange={(event) => updateContact(index, { phone_number: event.target.value })} /></div>
                <div className="field"><label htmlFor={`contact-relationship${suffix}`}>{local("Relationship (optional)", "रिश्ता (वैकल्पिक)")}</label><input id={`contact-relationship${suffix}`} maxLength={80} value={contact.relationship_label} onChange={(event) => updateContact(index, { relationship_label: event.target.value })} /></div>
              </div>
              {form.emergency_contacts.length > 1 && <button type="button" className="button button-secondary" onClick={() => update("emergency_contacts", form.emergency_contacts.filter((_, i) => i !== index))}>{local("Remove contact", "संपर्क हटाएँ")}</button>}
            </fieldset>;
          })}
          {form.emergency_contacts.length < 5 && <button type="button" className="button button-secondary" onClick={() => update("emergency_contacts", [...form.emergency_contacts, { ...blankContact }])}>{local("Add contact", "संपर्क जोड़ें")}</button>}
        </div></section>
        {error && <p className="form-error" role="alert">{error}</p>}{success && <p className="form-success" role="status">{success}</p>}
        <div><button className="button" type="submit" disabled={busy}>{busy ? local("Saving…", "सहेज रहे हैं…") : local("Save profile", "प्रोफ़ाइल सहेजें")}</button></div>
      </form>
      <aside className="panel side-note"><span className="status-pill">{local("Patient-reported", "रोगी द्वारा दर्ज")}</span><h2 style={{ marginTop: 17 }}>{local("You stay in control", "आपका नियंत्रण")}</h2><p>{local("These details are entered by you and are not clinically verified. Only fill in what you know.", "ये विवरण आपके द्वारा दर्ज हैं और चिकित्सकीय रूप से सत्यापित नहीं हैं। केवल ज्ञात जानकारी भरें।")}</p><p>{local("A blank allergy, condition, or medication field means it has not been recorded here. It does not mean “none.”", "एलर्जी, स्थिति या दवा का खाली फ़ील्ड बताता है कि जानकारी दर्ज नहीं है। इसका अर्थ ‘कोई नहीं’ नहीं है।")}</p><p>{local("Medical Passport is not a substitute for professional medical advice.", "मेडिकल पासपोर्ट पेशेवर चिकित्सा सलाह का विकल्प नहीं है।")}</p></aside>
    </div>}
  </main>;
}
