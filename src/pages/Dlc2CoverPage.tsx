import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import s from './Dlc2.module.css';

const asset = (path: string) => `${import.meta.env.BASE_URL}${path}`;

function ecgPath(): string {
  let d = 'M0 14';
  let x = 0;
  for (let i = 0; i < 8; i += 1) {
    d += ` H${x + 36} l6 -2 l3 -9 l5 24 l5 -30 l5 22 l4 -3 H${x + 60}`;
    x += 60;
  }
  return d;
}

export function Dlc2CoverPage() {
  const tr = useT();
  const navigate = useNavigate();
  return (
    <div className={s.root}>
      <div className={s.cover}>
        <img
          className={s.coverBg}
          src={asset('assets-private/dlc2/cover.png')}
          alt=""
          decoding="async"
        />
        <div className={s.coverShade} aria-hidden="true" />

        <svg className={s.ecg} viewBox="0 0 480 28" preserveAspectRatio="none" aria-hidden="true">
          <path className={s.ecgPath} d={ecgPath()} />
        </svg>

        <div className={s.coverCopy}>
          <p className={s.kicker}>{tr('dlc2.coverEyebrow')}</p>
          <h1 className={s.title}>{tr('dlc2.title')}</h1>
          <p className={s.subtitle}>{tr('dlc2.coverSubtitle')}</p>
          <p className={s.blurb}>{tr('dlc2.coverBlurb')}</p>
          <div className={s.actions}>
            <button type="button" className={s.enterBtn} onClick={() => navigate('/dlc2')}>
              <span>{tr('dlc2.enter')}</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          className={s.back}
          aria-label={tr('dlc2.back')}
          onClick={() => navigate('/')}
        >
          ×
        </button>

        <div className={s.coverScan} aria-hidden="true" />
      </div>
    </div>
  );
}