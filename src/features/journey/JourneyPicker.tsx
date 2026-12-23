import {
  useEffect,
  useId,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { Icon } from "../../shared/Icon";
import {
  conditions,
  lights,
  photoLight,
  places,
  type Journey,
} from "./journey";
import { journeyLabels } from "./labels";
import { SkyIcon } from "./SkyIcon";
import "./journey.css";

type Props = {
  journey: Journey;
  change: (patch: Partial<Journey>) => void;
  automatic: boolean;
  setAutomatic: (value: boolean) => void;
  progress: RefObject<HTMLDivElement | null>;
  locale: string;
  disabled: boolean;
};

const modes = ["auto", "manual"] as const;

function Choices<T extends string>({
  legend,
  options,
  current,
  select,
  children,
}: {
  legend: string;
  options: readonly T[];
  current: T;
  select: (value: T) => void;
  children: (value: T) => ReactNode;
}) {
  const name = useId();
  return (
    <fieldset>
      <legend>{legend}</legend>
      <div className="journey-options">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={name}
              value={option}
              checked={option === current}
              // A second click on the active setting locks this scene, too.
              onClick={option === current ? () => select(option) : undefined}
              onChange={() => select(option)}
            />
            {children(option)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function JourneyPicker({
  journey,
  change,
  automatic,
  setAutomatic,
  progress,
  locale,
  disabled,
}: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(false);
  const { place, light, weather } = journey;
  const copy = journeyLabels(locale);
  const summary = copy[place] + " · " + copy[light];
  const mode = automatic ? "auto" : "manual";

  function dismiss() {
    setOpen(false);
    trigger.current?.focus({ preventScroll: true });
  }

  useEffect(() => {
    if (disabled) {
      setOpen(false);
      return;
    }
    if (!open) return;
    const picker = root.current!;
    picker
      .querySelector<HTMLInputElement>("input:checked")
      ?.focus({ preventScroll: true });

    function outside(event: Event) {
      if (event.target instanceof Node && !picker.contains(event.target))
        setOpen(false);
    }
    function handleKey(event: KeyboardEvent) {
      // Leave native radio navigation intact and keep the player's shortcuts idle.
      event.stopPropagation();
      if (event.key === "Escape") {
        event.preventDefault();
        dismiss();
      }
    }
    document.addEventListener("keydown", handleKey);
    document.addEventListener("pointerdown", outside, true);
    document.addEventListener("focusin", outside);
    return () => {
      document.removeEventListener("keydown", handleKey);
      document.removeEventListener("pointerdown", outside, true);
      document.removeEventListener("focusin", outside);
    };
  }, [open, disabled]);

  return (
    <div ref={root} className="journey-picker" hidden={disabled}>
      <button
        ref={trigger}
        className="journey-toggle"
        type="button"
        aria-label={[summary, copy[weather], copy[mode], copy.title].join(", ")}
        aria-haspopup="dialog"
        aria-controls={open ? id : undefined}
        aria-expanded={open}
        title={copy.title}
        onClick={() => setOpen(!open)}
        onKeyDown={(event) => {
          if (event.key === " ") event.stopPropagation();
        }}
      >
        <SkyIcon light={light} weather={weather} />
        <span className="journey-summary" key={summary}>
          {summary}
        </span>
        {automatic && <span className="journey-auto">{copy.auto}</span>}
        <span className="journey-chevron" aria-hidden="true" />
      </button>
      {automatic && (
        <div aria-hidden="true" ref={progress} className="journey-progress" />
      )}
      {open && (
        <div
          id={id}
          role="dialog"
          className="journey-card"
          aria-label={copy.title}
          aria-describedby={id + "-hint"}
        >
          <div className="journey-heading">
            <strong>{copy.title}</strong>
            <time dateTime="1994">1994</time>
            <button type="button" aria-label={copy.close} onClick={dismiss}>
              <Icon name="close" />
            </button>
          </div>
          <div className="journey-mode">
            <Choices
              legend={copy.mode}
              options={modes}
              current={mode}
              select={(value) => {
                if (value !== mode) setAutomatic(value === "auto");
              }}
            >
              {(value) => copy[value]}
            </Choices>
            <p id={id + "-hint"}>
              {automatic ? copy.autoHint : copy.manualHint}
            </p>
          </div>
          <Choices
            legend={copy.place}
            options={places}
            current={place}
            select={(place) => change({ place })}
          >
            {(value) => (
              <span className="journey-view" data-light={light}>
                <img
                  src={`/journey/${value}-${photoLight(light)}.webp`}
                  alt=""
                  draggable={false}
                />
                <span>{copy[value]}</span>
              </span>
            )}
          </Choices>
          <Choices
            legend={copy.light}
            options={lights}
            current={light}
            select={(light) => change({ light })}
          >
            {(value) => (
              <span className="journey-condition">
                <SkyIcon light={value} />
                {copy[value]}
              </span>
            )}
          </Choices>
          <Choices
            legend={copy.weather}
            options={conditions}
            current={weather}
            select={(weather) => change({ weather })}
          >
            {(value) => (
              <span className="journey-condition">
                <SkyIcon weather={value} light={light} />
                {copy[value]}
              </span>
            )}
          </Choices>
        </div>
      )}
    </div>
  );
}
