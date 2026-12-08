import type { BusinessProfile, BusinessVertical } from '@nubea-ecomm/wapo-sdk'
import { Input } from '@wapo/ui/input'
import { NativeSelect } from '@wapo/ui/native-select'
import { Textarea } from '@wapo/ui/textarea'
import { Store } from 'lucide-react'
import { useI18n } from '../app/i18n'
import {
  businessVerticalLabel,
  businessVerticals,
} from './business-profile-verticals'
import { Field, Panel } from './ui'

export function BusinessProfileFields({
  profile,
  update,
  websiteOne,
  websiteTwo,
  updateWebsite,
}: {
  profile: BusinessProfile
  update: (patch: Partial<BusinessProfile>) => void
  websiteOne: string
  websiteTwo: string
  updateWebsite: (index: 0 | 1, value: string) => void
}) {
  const { t, language } = useI18n()

  return (
    <Panel title={t('businessProfile.title')}>
      <div className="mb-6 flex items-center gap-4">
        <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-full border bg-muted">
          {profile.profile_picture_url ? (
            <img
              alt={t('businessProfile.imageAlt')}
              className="size-full object-cover"
              height={80}
              referrerPolicy="no-referrer"
              src={profile.profile_picture_url}
              width={80}
            />
          ) : (
            <Store className="size-7 text-muted-foreground" />
          )}
        </div>
        <div>
          <p className="font-medium text-sm">{t('businessProfile.image')}</p>
          <p className="mt-1 text-muted-foreground text-xs">
            {t('businessProfile.imageHint')}
          </p>
        </div>
      </div>
      <div className="grid gap-4">
        <Field
          hint={`${profile.about?.length || 0}/139`}
          label={t('businessProfile.about')}
        >
          <Input
            maxLength={139}
            onChange={(event) => update({ about: event.target.value })}
            required
            value={profile.about || ''}
          />
        </Field>
        <Field label={t('businessProfile.description')}>
          <Textarea
            maxLength={512}
            onChange={(event) => update({ description: event.target.value })}
            rows={4}
            value={profile.description || ''}
          />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label={t('businessProfile.address')}>
            <Input
              maxLength={256}
              onChange={(event) => update({ address: event.target.value })}
              value={profile.address || ''}
            />
          </Field>
          <Field label={t('businessProfile.email')}>
            <Input
              maxLength={128}
              onChange={(event) => update({ email: event.target.value })}
              type="email"
              value={profile.email || ''}
            />
          </Field>
        </div>
        <Field label={t('businessProfile.category')}>
          <NativeSelect
            onChange={(event) =>
              update({ vertical: event.target.value as BusinessVertical })
            }
            value={profile.vertical || ''}
          >
            <option
              disabled
              value=""
            >
              {t('businessProfile.chooseCategory')}
            </option>
            {businessVerticals.map((vertical) => (
              <option
                key={vertical}
                value={vertical}
              >
                {businessVerticalLabel(language, vertical)}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          {[websiteOne, websiteTwo].map((website, index) => (
            <Field
              // biome-ignore lint/suspicious/noArrayIndexKey: two fixed website slots; the index is the slot
              key={index}
              label={`${t('businessProfile.website')} ${index + 1}`}
            >
              <Input
                maxLength={256}
                onChange={(event) =>
                  updateWebsite(index as 0 | 1, event.target.value)
                }
                placeholder={
                  index === 0
                    ? 'https://example.com'
                    : 'https://instagram.com/example'
                }
                type="url"
                value={website}
              />
            </Field>
          ))}
        </div>
      </div>
    </Panel>
  )
}
