
const STEPS = ["Details", "Payment", "Tenant confirmation"];

type Props = {
  current: 1 | 2 | 3;
  allDone?: boolean;
};

export default function BookingStepper({ current, allDone = false }: Props) {
  return (
    <ol className="my-6 flex flex-wrap items-center gap-3 text-sm">
      {STEPS.map((step, index) => {
        const number = index + 1;
        const isDone = allDone || number < current;
        const isActive = !allDone && number === current;

        return (
          <li
            key={step}
            className="flex items-center gap-2"
            aria-current={isActive ? "step" : undefined}
          >
            <span
              className={`flex h-7 w-7 items-center justify-center rounded-full font-semibold ${
                isDone || isActive
                  ? "bg-primary-600 text-white"
                  : "bg-surface-100 text-ink-500"
              }`}
            >
              {number}
            </span>
            <span
              className={
                isActive
                  ? "font-semibold text-ink-900"
                  : isDone
                    ? "text-ink-700"
                    : "text-ink-500"
              }
            >
              {step}
            </span>
            {index < STEPS.length - 1 && (
              <span className={`mx-1 h-px w-8 ${isDone ? "bg-primary-600" : "bg-outline"}`} />
            )}
          </li>
        );
      })}
    </ol>
  );
}
