"use client";

import type { ReactNode } from "react";
import type { ClientMatch } from "@/lib/documents/store";
import type { DocumentSettings } from "@/lib/documents/tour";
import { Field, FOCUS, Pane, SELECT } from "../travel/booking/parts";
import { documentsApi } from "./api";
import { NumberField, SuggestField, TextField } from "./fields";

const findClients = (search: string, signal: AbortSignal) => documentsApi<{ clients: ClientMatch[] }>(`clients?q=${encodeURIComponent(search)}`, { signal }).then((r) => r.clients);
const showClient = (c: ClientMatch) => ({ title: c.name || c.email, detail: [c.phone, c.email].filter(Boolean).join(" · ") });

type Person = { clientId: string; guest: string; phone: string; whatsapp: string; email: string; consultant: { name: string; phone: string } };
type Party = { adults: number | null; children: number | null; childAges: string; infants: number | null };

/** Who the document is for. People quoted before are suggested by name or number. */
export function PersonPane({ title = "Customer", nameLabel = "Customer name", value, settings, onChange, children }: {
  title?: string; nameLabel?: string; value: Person; settings: DocumentSettings; onChange: (patch: Partial<Person>) => void; children?: ReactNode;
}) {
  const pick = (c: ClientMatch) => onChange({ clientId: c.id, guest: c.name, phone: c.phone, whatsapp: c.whatsapp, email: c.email });
  const { consultant } = value;
  const consultants = settings.consultants.some((c) => c.name === consultant.name) || !consultant.name ? settings.consultants : [consultant, ...settings.consultants];
  return (
    <Pane title={title}>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <SuggestField label={nameLabel} value={value.guest} maxLength={160} placeholder="Mrs. Asha Kumar" onChange={(guest) => onChange({ guest, ...(guest ? {} : { clientId: "" }) })} find={findClients} show={showClient} onPick={pick} />
        <SuggestField label="Mobile number" value={value.phone} maxLength={40} inputMode="tel" placeholder="98765 43210" onChange={(phone) => onChange({ phone, clientId: "" })} find={findClients} show={showClient} onPick={pick} />
        <TextField label="WhatsApp number" optional value={value.whatsapp} maxLength={40} inputMode="tel" placeholder="Same as mobile" onChange={(whatsapp) => onChange({ whatsapp })} />
        <TextField label="Email" optional type="email" value={value.email} maxLength={254} onChange={(email) => onChange({ email })} />
        <Field label="Travel consultant">
          <select className={`${SELECT} ${FOCUS}`} value={consultant.name} onChange={(e) => onChange({ consultant: consultants.find((c) => c.name === e.target.value) ?? consultant })}>
            {consultants.map((c) => <option key={c.name} value={c.name}>{[c.name, c.phone].filter(Boolean).join(", ")}</option>)}
          </select>
        </Field>
        {children}
      </div>
    </Pane>
  );
}

export function PartyFields({ value, onChange }: { value: Party; onChange: (patch: Partial<Party>) => void }) {
  return (
    <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
      <NumberField label="Adults" value={value.adults} onChange={(adults) => onChange({ adults })} />
      <NumberField label="Children" value={value.children} onChange={(children) => onChange({ children })} />
      <TextField label="Child ages" value={value.childAges} maxLength={100} placeholder="5 and 8 years" disabled={!value.children} onChange={(childAges) => onChange({ childAges })} />
      <NumberField label="Infants" value={value.infants} onChange={(infants) => onChange({ infants })} />
    </div>
  );
}
