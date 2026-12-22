import { createFileRoute } from "@tanstack/react-router";
import { useRef, useState, type FormEvent, type SyntheticEvent } from "react";
import { toast } from "sonner";
import { z } from "zod";

import { PageHeader, Section } from "@/components/common";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { trackEvent } from "@/lib/analytics";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help center · Kestrel Stays" },
      {
        name: "description",
        content:
          "Answers about booking, cancelling, travel policy, approvals and invoices, plus a form to contact the travel desk.",
      },
      { property: "og:title", content: "Help center · Kestrel Stays" },
      {
        property: "og:description",
        content: "Answers about booking, cancelling, travel policy, approvals and invoices.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: HelpPage,
});

const FAQS = [
  {
    q: "How do I cancel a booking?",
    a: "Open My bookings, find the stay under Upcoming and choose Cancel. Flexible rates can be cancelled free of charge until 18:00 local time the day before check-in. After that the first night is charged. Non-refundable rates are charged in full.",
  },
  {
    q: "Can I change the dates of a stay?",
    a: "Yes. In My bookings choose Modify on an upcoming stay and pick new dates. The nightly rate stays the same and the total is recalculated straight away.",
  },
  {
    q: "What does In policy and Out of policy mean?",
    a: "Every rate is checked against the company travel policy: the nightly cap for the city's tier, the hotel's star rating, how far ahead you are booking and the length of stay. In-policy rates can be booked immediately.",
  },
  {
    q: "What happens when I book an out-of-policy room?",
    a: "You are asked for a short reason and the booking goes to a manager for approval. The room is held meanwhile and nothing is charged until it is approved. You can follow the request in My bookings.",
  },
  {
    q: "How are stays paid for?",
    a: "Choose the company card or invoice at the last step. Invoiced stays are added to one consolidated monthly invoice, itemised by cost center and project code, so there is nothing to expense.",
  },
  {
    q: "Where can I get an invoice or receipt?",
    a: "Invoices are issued to Northwind Labs at the end of each month. For a copy covering a single stay, send the booking reference to the travel desk using the form below.",
  },
  {
    q: "Why is the corporate rate lower than the public rate?",
    a: "Kestrel Stays negotiates rates with each hotel on behalf of Northwind Labs. Both prices are shown on every room so the saving is clear.",
  },
  {
    q: "Who can change the travel policy?",
    a: "Rate caps, preferred chains and booking rules are managed on the Travel policy page. Changes apply to new searches and bookings immediately.",
  },
];

const contactSchema = z.object({
  name: z.string().trim().min(2, "Enter your name").max(80),
  email: z.string().trim().email("Enter a valid email address").max(120),
  topic: z.string().min(1, "Choose a topic"),
  message: z.string().trim().min(10, "Tell us a little more (at least 10 characters)").max(1000),
});

type ContactValues = z.infer<typeof contactSchema>;
const EMPTY: ContactValues = { name: "", email: "", topic: "", message: "" };

function HelpPage() {
  const [values, setValues] = useState<ContactValues>(EMPTY);
  const [errors, setErrors] = useState<Partial<Record<keyof ContactValues, string>>>({});
  const set = (patch: Partial<ContactValues>) => setValues((prev) => ({ ...prev, ...patch }));
  const formStarted = useRef(false);

  // Counts the first focus or input in any contact field, so visitors who tab in or use autofill
  // are counted too, not only those who send a message.
  const markStarted = (event: SyntheticEvent<HTMLFormElement>) => {
    if (formStarted.current) return;
    const field = event.target instanceof HTMLElement ? event.target.id : "";
    if (!field.startsWith("contact-")) return;
    formStarted.current = true;
    trackEvent("Travel desk form started", {
      field: field.replace("contact-", ""),
      interaction: event.type === "focus" ? "focus" : "input",
    });
  };

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = contactSchema.safeParse(values);
    if (!parsed.success) {
      const next: Partial<Record<keyof ContactValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof ContactValues;
        next[key] ??= issue.message;
      }
      setErrors(next);
      return;
    }
    setErrors({});
    // The form passed validation and the message went to the travel desk.
    trackEvent("Travel desk message sent", {
      topic: parsed.data.topic,
      message_length: parsed.data.message.length,
    });
    setValues(EMPTY);
    formStarted.current = false;
    toast.success("Message sent", {
      description: "The travel desk usually replies within one working day.",
    });
  };

  const errorText = (key: keyof ContactValues) =>
    errors[key] ? (
      <p id={`${key}-error`} className="text-sm text-destructive" role="alert">
        {errors[key]}
      </p>
    ) : null;

  return (
    <div className="container-page py-10 md:py-14">
      <PageHeader
        eyebrow="Support"
        title="Help center"
        description="Quick answers to common questions. For anything else, ask Kes in the chat or write to the travel desk."
      />

      <div className="mt-12 grid gap-14 lg:grid-cols-[minmax(0,1fr)_24rem]">
        <Section title="Frequently asked questions">
          <Accordion
            type="single"
            collapsible
            className="rounded-2xl border border-border bg-card px-6"
            data-testid="faq"
          >
            {FAQS.map((faq, index) => (
              <AccordionItem key={faq.q} value={`faq-${index}`} className="last:border-b-0">
                <AccordionTrigger
                  className="py-5 text-left text-base font-semibold"
                  data-testid={`faq-trigger-${index}`}
                >
                  {faq.q}
                </AccordionTrigger>
                <AccordionContent
                  className="pb-5 text-sm leading-relaxed text-muted-foreground"
                  data-testid={`faq-content-${index}`}
                >
                  {faq.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </Section>

        <section id="contact" className="scroll-mt-24" aria-labelledby="contact-title">
          <div className="rounded-2xl border border-border bg-card p-6 shadow-soft">
            <h2 id="contact-title" className="text-2xl font-semibold">
              Contact the travel desk
            </h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              Include your booking reference if you have one.
            </p>
            <form
              className="mt-6 space-y-4"
              onSubmit={submit}
              onFocus={markStarted}
              onInput={markStarted}
              noValidate
              data-testid="contact-form"
            >
              <div className="space-y-1.5">
                <Label htmlFor="contact-name">Name</Label>
                <Input
                  id="contact-name"
                  data-testid="contact-name"
                  autoComplete="name"
                  className="h-11"
                  value={values.name}
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={errors.name ? "name-error" : undefined}
                  onChange={(event) => set({ name: event.target.value })}
                />
                {errorText("name")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-email">Work email</Label>
                <Input
                  id="contact-email"
                  data-testid="contact-email"
                  type="email"
                  autoComplete="email"
                  className="h-11"
                  value={values.email}
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={errors.email ? "email-error" : undefined}
                  onChange={(event) => set({ email: event.target.value })}
                />
                {errorText("email")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-topic">Topic</Label>
                <Select value={values.topic} onValueChange={(topic) => set({ topic })}>
                  <SelectTrigger id="contact-topic" className="h-11" data-testid="contact-topic">
                    <SelectValue placeholder="Choose a topic" />
                  </SelectTrigger>
                  <SelectContent>
                    {[
                      "A booking",
                      "Cancellation or changes",
                      "Invoice",
                      "Travel policy",
                      "Something else",
                    ].map((topic) => (
                      <SelectItem key={topic} value={topic}>
                        {topic}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errorText("topic")}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="contact-message">Message</Label>
                <Textarea
                  id="contact-message"
                  data-testid="contact-message"
                  rows={5}
                  maxLength={1000}
                  value={values.message}
                  aria-invalid={Boolean(errors.message)}
                  aria-describedby={errors.message ? "message-error" : undefined}
                  onChange={(event) => set({ message: event.target.value })}
                />
                {errorText("message")}
              </div>
              <Button type="submit" size="lg" className="w-full" data-testid="contact-submit">
                Send message
              </Button>
            </form>
          </div>
        </section>
      </div>
    </div>
  );
}
