import { useId } from "react";

export const inputClass = "mt-1 block w-full rounded border border-line bg-page px-3 py-2 font-normal";

type Props = {
  dateLabel: string;
  minDate: string;
  date: string;
  startTime: string;
  endTime: string;
  onDateChange: (value: string) => void;
  onStartTimeChange: (value: string) => void;
  onEndTimeChange: (value: string) => void;
};

// Day, start and end of a shift; shared by the new shift and edit shift forms.
// An end before the start means a night shift that ends the next day, which the hint says aloud.
export default function ShiftTimeFields(props: Props) {
  const hintId = useId();
  const { startTime, endTime } = props;
  const endsNextDay = startTime !== "" && endTime !== "" && endTime < startTime;

  return (
    <>
      <label className="block text-sm font-medium">
        {props.dateLabel}
        <input
          type="date"
          required
          min={props.minDate}
          value={props.date}
          onChange={(e) => props.onDateChange(e.target.value)}
          className={inputClass}
        />
      </label>

      <div>
        <div className="grid grid-cols-2 gap-3">
          <label className="block text-sm font-medium">
            Alkaa
            <input
              type="time"
              required
              value={startTime}
              onChange={(e) => props.onStartTimeChange(e.target.value)}
              className={inputClass}
            />
          </label>
          <label className="block text-sm font-medium">
            Päättyy
            <input
              type="time"
              required
              value={endTime}
              onChange={(e) => props.onEndTimeChange(e.target.value)}
              aria-describedby={hintId}
              className={inputClass}
            />
          </label>
        </div>
        {/* Always in the DOM so screen readers notice when the text appears */}
        <p id={hintId} aria-live="polite" className="mt-1 text-sm text-muted">
          {endsNextDay ? "Vuoro päättyy seuraavana päivänä." : ""}
        </p>
      </div>
    </>
  );
}
