import { Input } from '@wapo/ui/input'
import { Eye, EyeOff } from 'lucide-react'
import { type ComponentProps, useEffect, useId, useRef, useState } from 'react'
import { useI18n } from '../app/i18n'
import { passwordBytes, passwordScore } from '../lib/password-strength'

export function PasswordInput({
  value,
  strength = false,
  id,
  disabled,
  ...props
}: Omit<ComponentProps<'input'>, 'type' | 'value' | 'ref'> & {
  value: string
  strength?: boolean
}) {
  const { t } = useI18n()
  const generated = useId()
  const inputID = id || generated
  const feedbackID = `${inputID}-strength`
  const input = useRef<HTMLInputElement>(null)
  const [visible, setVisible] = useState(false)
  const [score, setScore] = useState<number | null>(null)
  const [unavailable, setUnavailable] = useState(false)
  const bytes = passwordBytes(value)
  const invalidLength = strength && bytes > 0 && (bytes < 12 || bytes > 72)
  const lengthMessage =
    bytes < 12 ? t('passwordStrength.short') : t('passwordStrength.long')

  useEffect(() => {
    input.current?.setCustomValidity(invalidLength ? lengthMessage : '')
  }, [invalidLength, lengthMessage])
  useEffect(() => {
    if (!value) {
      setVisible(false)
    }
  }, [value])
  useEffect(() => {
    setScore(null)
    setUnavailable(false)

    if (!(strength && value) || bytes < 12 || bytes > 72) {
      return
    }

    let cancelled = false
    const timer = window.setTimeout(() => {
      void passwordScore(value)
        .then((result) => {
          if (!cancelled) {
            setScore(result)
          }
        })
        .catch(() => {
          if (!cancelled) {
            setUnavailable(true)
          }
        })
    }, 200)

    return () => {
      cancelled = true
      clearTimeout(timer)
    }
  }, [value, strength, bytes])
  const grade = invalidLength
    ? 'invalid'
    : score === null
      ? 'pending'
      : score < 2
        ? 'weak'
        : score === 2
          ? 'fair'
          : score === 3
            ? 'good'
            : 'strong'
  const label = invalidLength
    ? lengthMessage
    : score === null
      ? t(
          unavailable
            ? 'passwordStrength.unavailable'
            : 'passwordStrength.checking',
        )
      : t(
          score < 2
            ? 'passwordStrength.weak'
            : score === 2
              ? 'passwordStrength.fair'
              : score === 3
                ? 'passwordStrength.good'
                : 'passwordStrength.strong',
        )

  return (
    <div className="password-field">
      <div className="password-control">
        <Input
          {...props}
          aria-describedby={
            [props['aria-describedby'], strength && value ? feedbackID : null]
              .filter(Boolean)
              .join(' ') || undefined
          }
          aria-invalid={invalidLength || props['aria-invalid']}
          disabled={disabled}
          id={inputID}
          maxLength={strength ? undefined : props.maxLength}
          minLength={strength ? undefined : props.minLength}
          ref={input}
          type={visible ? 'text' : 'password'}
          value={value}
        />
        <button
          aria-controls={inputID}
          aria-label={t(
            visible ? 'passwordStrength.hide' : 'passwordStrength.show',
          )}
          aria-pressed={visible}
          className="password-visibility"
          disabled={disabled}
          onClick={() => setVisible((current) => !current)}
          type="button"
        >
          {visible ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
        </button>
      </div>
      {strength && value && (
        <div
          aria-live="polite"
          className="password-feedback"
          data-grade={grade}
          id={feedbackID}
          role="status"
        >
          {/* biome-ignore lint/a11y/useSemanticElements: segmented meter drawn with child spans; <meter> cannot hold children */}
          <div
            aria-label={t('passwordStrength.label')}
            aria-valuemax={4}
            aria-valuemin={0}
            aria-valuenow={invalidLength ? 0 : (score ?? 0)}
            aria-valuetext={label}
            className="password-meter"
            role="meter"
          >
            {[1, 2, 3, 4].map((level) => (
              <span
                data-filled={
                  invalidLength
                    ? level === 1
                    : score !== null && level <= Math.max(1, score)
                }
                key={level}
              />
            ))}
          </div>
          <div className="password-summary">
            <span>{label}</span>
            <span>{bytes}/72 bytes</span>
          </div>
          {!invalidLength && (
            <p>
              {t(
                score !== null && score < 3
                  ? 'passwordStrength.advice'
                  : 'passwordStrength.estimate',
              )}
            </p>
          )}
        </div>
      )}
    </div>
  )
}
