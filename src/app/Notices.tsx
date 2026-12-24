import { useTranslation } from 'react-i18next'
import { DAMAGED_KEY } from '../storage/persistence'
import controls from '../ui/controls.module.css'
import { download } from '../ui/download'
import layout from '../ui/layout.module.css'
import styles from './Notices.module.css'
import { store, useStore } from './store'

export function Notices() {
  const { t } = useTranslation()
  const { recovered, undoable, persistent } = useStore()

  return (
    <div role="status">
      {!persistent && (
        <div className={styles.notice}>
          <div className={layout.wide}>
            <p>{t('app.notSaved')}</p>
          </div>
        </div>
      )}
      {recovered && (
        <div className={styles.notice}>
          <div className={layout.wide}>
            <p>{t('app.recovered')}</p>
            <button
              type="button"
              className={controls.button}
              onClick={() => {
                download(`${DAMAGED_KEY.replace(':', '-')}.txt`, 'text/plain', store.readDamaged())
              }}
            >
              {t('app.recoveredDownload')}
            </button>
            <button type="button" className={controls.button} onClick={store.dismissRecovery}>
              {t('app.dismiss')}
            </button>
          </div>
        </div>
      )}
      {undoable && (
        <div className={styles.notice}>
          <div className={layout.wide}>
            <p>{t(undoable === 'reset' ? 'app.resetDone' : 'app.discardDone')}</p>
            <button type="button" className={controls.button} onClick={store.undo}>
              {t('app.undo')}
            </button>
            <button type="button" className={controls.button} onClick={store.keep}>
              {t('app.dismiss')}
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
