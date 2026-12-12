// PersonFields — the person boxes of the shared add drawer: "The person" (Individual)
// and "Main contact" (Business). First name, Last name, Title (a business's contact),
// then labeled Email rows and Phone rows. The tour hooks are the ones today's forms
// carry (Gate D row 20), passed in by the drawer so SPARK and OLIVER keep their own.
import { ContactPointRows, addInputCls, addLabelCls, addGroupHeadCls } from "./ContactPointRows";
import { EMAIL_LABELS, PHONE_LABELS, type PersonBoxes } from "../../lib/customers/addCustomerModel";

export function PersonFields({
  heading, pill, value, onChange, showTitle, accent, tour, unknownNote, testid, afterName, afterEmail, afterPhone,
}: {
  /** Drawn right under the name boxes (the New contact window puts the "already in your contacts" card here). */
  afterName?: React.ReactNode;
  /** Codex r12: the match card drawn right under the Email rows / Phone rows when that field matched. */
  afterEmail?: React.ReactNode;
  afterPhone?: React.ReactNode;
  heading: string;
  /** "Primary" beside Main contact. */
  pill?: string;
  value: PersonBoxes;
  onChange: (next: PersonBoxes) => void;
  showTitle: boolean;
  accent: string;
  tour: { first?: string; last?: string; email?: string };
  /** Set = the boxes are hidden and this sentence stands in ("Main contact not known yet…"). */
  unknownNote?: string | null;
  testid: string;
}) {
  return (
    <div className="flex flex-col gap-2" data-testid={testid}>
      <div className={addGroupHeadCls}>
        <span>{heading}</span>
        {pill && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[11.5px] font-bold normal-case tracking-normal text-slate-500">{pill}</span>}
      </div>
      {unknownNote ? (
        <div className="border-l-[3px] border-slate-300 pl-2.5 text-[13px] text-slate-500" data-testid={`${testid}-unknown`}>{unknownNote}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-2">
            <label className={addLabelCls}>First name
              <input className={addInputCls} name="first_name" data-tour={tour.first} value={value.first}
                onChange={(e) => onChange({ ...value, first: e.target.value })} />
            </label>
            <label className={addLabelCls}>Last name
              <input className={addInputCls} name="last_name" data-tour={tour.last} value={value.last}
                onChange={(e) => onChange({ ...value, last: e.target.value })} />
            </label>
          </div>
          {afterName}
          {showTitle && (
            <label className={addLabelCls}>Title
              <input className={addInputCls} value={value.title} placeholder="Property manager"
                onChange={(e) => onChange({ ...value, title: e.target.value })} />
            </label>
          )}
          <div className={addGroupHeadCls}><span>Email</span></div>
          <ContactPointRows kind="email" noun="email" rows={value.emails} labels={EMAIL_LABELS} accent={accent}
            firstInputTour={tour.email} testid={`${testid}-emails`} onChange={(emails) => onChange({ ...value, emails })} />
          {afterEmail}
          <div className={addGroupHeadCls}><span>Phone</span></div>
          <ContactPointRows kind="phone" noun="phone" rows={value.phones} labels={PHONE_LABELS} accent={accent}
            testid={`${testid}-phones`} onChange={(phones) => onChange({ ...value, phones })} />
          {afterPhone}
        </>
      )}
    </div>
  );
}
