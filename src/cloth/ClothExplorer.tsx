import { useMemo, useState, type PointerEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { useLang } from '../app/store'
import type { Content, Survey } from '../domain/model'
import controls from '../ui/controls.module.css'
import { ClothPicture } from './Cloth'
import { ClothKey } from './ClothKey'
import { ClothTable } from './ClothTable'
import styles from './cloth.module.css'
import { layOut, nearestThread, threadCentre } from './geometry'
import { weave } from './model'
import { ResponseReader } from './ResponseReader'
import { useWidth } from './useWidth'

type ClothExplorerProps = {
  survey: Survey
  /** Adds the version this content would become. */
  draft?: Content
  /** A response to start on, such as the one the visitor just sent. */
  highlight?: string | null
}

export function ClothExplorer({ survey, draft, highlight }: ClothExplorerProps) {
  const { t } = useTranslation()
  const lang = useLang()
  const cloth = useMemo(() => weave(survey, draft), [survey, draft])
  const responses = useMemo(() => cloth.columns.flatMap((column) => column.responses), [cloth])

  const [measure, width] = useWidth()
  const geometry = useMemo(
    () =>
      layOut(
        cloth.columns.map((column) => column.responses.length),
        draft !== undefined,
        width,
      ),
    [cloth, draft, width],
  )

  const [chosen, setChosen] = useState<number | null>(null)
  const [reading, setReading] = useState(false)
  const highlighted = responses.findIndex(({ id }) => id === highlight)
  const fallback = highlighted >= 0 ? highlighted : responses.length - 1
  const selected = Math.min(chosen ?? fallback, responses.length - 1)
  const response = responses[selected]
  const position = threadCentre(geometry, selected)

  function follow(event: PointerEvent<HTMLElement>, area: HTMLElement) {
    const box = area.getBoundingClientRect()
    const inline = lang === 'ar' ? box.right - event.clientX : event.clientX - box.left
    const thread = nearestThread(geometry, inline - (box.width - width))
    if (thread !== null) setChosen(thread)
  }

  const label = t('cloth.label', {
    responses: t('home.responses', { count: responses.length }),
    versions: t('cloth.versions', { count: cloth.columns.length }),
  })

  return (
    <figure className={styles.figure}>
      <div
        className={styles.surface}
        role="img"
        aria-label={label}
        onPointerMove={(event) => {
          if (event.pointerType === 'mouse' || event.buttons) follow(event, event.currentTarget)
        }}
        onPointerDown={(event) => {
          follow(event, event.currentTarget)
        }}
      >
        <div className={styles.measure} ref={measure} />
        {width > 0 && (
          <ClothPicture
            cloth={cloth}
            geometry={geometry}
            lang={lang}
            arriving={highlighted >= 0 ? highlighted : null}
          />
        )}
        {response && (
          <div
            className={styles.cursor}
            style={{ insetInlineStart: `calc(var(--labels) + ${position}px)` }}
          />
        )}
      </div>

      {response && (
        <>
          <div
            className={styles.shuttle}
            onPointerDown={(event) => {
              event.currentTarget.setPointerCapture(event.pointerId)
              follow(event, event.currentTarget)
            }}
            onPointerMove={(event) => {
              if (event.buttons) follow(event, event.currentTarget)
            }}
          >
            <input
              type="range"
              min={1}
              max={responses.length}
              value={selected + 1}
              aria-label={t('cloth.pick')}
              aria-valuetext={t('cloth.position', {
                position: selected + 1,
                total: responses.length,
                version: response.version,
              })}
              onChange={(event) => {
                setChosen(event.target.valueAsNumber - 1)
              }}
            />
            <span className={styles.shuttleMark} style={{ insetInlineStart: position }} />
          </div>
          <div className={styles.readout}>
            <p>
              <strong>
                {t('cloth.position', {
                  position: selected + 1,
                  total: responses.length,
                  version: response.version,
                })}
              </strong>
              {response.id === highlight && <> {t('cloth.yours')}</>}
            </p>
            <button
              type="button"
              className={`${controls.button} ${controls.onCloth}`}
              onClick={() => {
                setReading(true)
              }}
            >
              {t('cloth.read')}
            </button>
          </div>
        </>
      )}

      <ClothKey />
      <ClothTable cloth={cloth} />

      {reading && response && (
        <ResponseReader
          survey={survey}
          response={response}
          position={selected}
          total={responses.length}
          onMove={setChosen}
          onClose={() => {
            setReading(false)
          }}
        />
      )}
    </figure>
  )
}
