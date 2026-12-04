export default function ComplaintForm({
  whatHappened,
  nearbyLandmark,
  errors,
  onWhatHappenedChange,
  onLandmarkChange,
  onSubmit,
}) {
  const hasAnyError = Boolean(errors.whatHappened || errors.nearbyLandmark);

  return (
    <section className="card" aria-label="Missed pickup report form">
      <form className="report-form" onSubmit={onSubmit} noValidate>
        {hasAnyError && (
          <div className="form-alert" role="alert">
            Please fill in both fields before previewing your report.
          </div>
        )}

        <div className="field-group">
          <label className="field-label" htmlFor="what-happened">
            What happened?
          </label>
          <textarea
            id="what-happened"
            name="whatHappened"
            className={`field-textarea${errors.whatHappened ? " has-error" : ""}`}
            placeholder="e.g. Dry waste auto-tipper skipped 4th Cross this morning; two bags are still outside Gate 12."
            value={whatHappened}
            onChange={(event) => onWhatHappenedChange(event.target.value)}
            aria-invalid={Boolean(errors.whatHappened)}
            aria-describedby={
              errors.whatHappened ? "what-happened-error" : undefined
            }
          />
          {errors.whatHappened && (
            <p id="what-happened-error" className="field-error" role="alert">
              {errors.whatHappened}
            </p>
          )}
        </div>

        <div className="field-group">
          <label className="field-label" htmlFor="nearby-landmark">
            Nearby landmark
          </label>
          <input
            id="nearby-landmark"
            name="nearbyLandmark"
            type="text"
            className={`field-input${errors.nearbyLandmark ? " has-error" : ""}`}
            placeholder="e.g. Opposite Jayanagar 4th Block Shopping Complex"
            value={nearbyLandmark}
            onChange={(event) => onLandmarkChange(event.target.value)}
            aria-invalid={Boolean(errors.nearbyLandmark)}
            aria-describedby={
              errors.nearbyLandmark
                ? "nearby-landmark-hint nearby-landmark-error"
                : "nearby-landmark-hint"
            }
          />
          <p id="nearby-landmark-hint" className="field-hint">
            Add a bus stop, metro pillar, park gate, or main cross road so the
            ward crew can locate the spot quickly.
          </p>
          {errors.nearbyLandmark && (
            <p id="nearby-landmark-error" className="field-error" role="alert">
              {errors.nearbyLandmark}
            </p>
          )}
        </div>

        <div className="form-actions">
          <button type="submit" className="btn btn-primary">
            Preview report
          </button>
        </div>
      </form>
    </section>
  );
}
