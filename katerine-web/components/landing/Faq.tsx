import { Icon } from "@/components/ui/Icon";

const QUESTIONS = [
  {
    q: "Where do you deliver?",
    a: "South Jakarta. Lunch arrives 11:00–13:00, dinner 17:00–18:00.",
  },
  {
    q: "What if I’m not home or working late?",
    a: "Skip or move that day in the app until 6 pm the night before. The meal moves to the end of your plan, so you don’t lose it.",
  },
  {
    q: "Can I choose my own meals?",
    a: "Yes. Pick every meal yourself, or let us choose and swap only the ones you don’t like.",
  },
  {
    q: "How do I pay?",
    a: "QRIS, bank transfer or card, once per plan. Offices can pay by monthly invoice.",
  },
];

export function Faq() {
  return (
    <section aria-labelledby="faq-h" className="border-t border-line">
      <div className="mx-auto flex max-w-[928px] flex-col gap-7 px-6 py-16 md:py-24">
        <h2 id="faq-h" className="text-[clamp(1.625rem,3vw,2.5rem)] leading-[1.1] font-extrabold tracking-[-0.03em]">
          Questions people ask first
        </h2>
        <div className="flex flex-col">
          {QUESTIONS.map((item) => (
            <details key={item.q} className="group border-b border-line">
              <summary className="flex min-h-11 cursor-pointer list-none items-center justify-between gap-5 py-5 text-[17px] font-semibold [&::-webkit-details-marker]:hidden">
                {item.q}
                <Icon
                  name="plus"
                  size={20}
                  className="flex-none transition-transform duration-200 ease-out-soft group-open:rotate-45"
                />
              </summary>
              <p className="animate-reveal pb-5 text-[15.5px] text-ink-subtle">{item.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
