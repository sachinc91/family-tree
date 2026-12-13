import type { DateBoxes } from "./api.ts";

/** The §4 messages for one field, shown under it (§8.1). */
export function Messages({ messages }: { messages: string[] }) {
  if (messages.length === 0) return null;
  return (
    <div className="text-red-700">
      {messages.map((message) => (
        <p key={message}>{message}</p>
      ))}
    </div>
  );
}

/** §8.3: a date is three boxes, day, month and year; the year alone may be filled (1.4). */
export function DateInput(props: { label: string; value: DateBoxes; onChange: (value: DateBoxes) => void; messages: string[] }) {
  const { label, value, onChange, messages } = props;
  const box = (part: keyof DateBoxes, name: string, width: string) => (
    <label className="flex flex-col gap-1">
      <span className="text-sm">{name}</span>
      <input
        inputMode="numeric"
        value={value[part]}
        onChange={(e) => onChange({ ...value, [part]: e.target.value })}
        className={`min-h-11 rounded border px-3 ${width}`}
      />
    </label>
  );
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="mt-1 flex gap-2">
        {box("day", "Day", "w-16")}
        {box("month", "Month", "w-16")}
        {box("year", "Year", "w-24")}
      </div>
      <Messages messages={messages} />
    </fieldset>
  );
}
