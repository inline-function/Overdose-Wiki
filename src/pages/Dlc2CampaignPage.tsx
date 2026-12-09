import { useNavigate } from 'react-router-dom';
import { useT } from '../i18n';
import s from './Dlc2.module.css';

const STAGES = [
  { time: '22:00', name: '入院' },
  { time: '23:00', name: '体温' },
  { time: '00:00', name: '血压' },
  { time: '01:00', name: '呼吸' },
  { time: '02:00', name: '解离' },
  { time: '03:00', name: '谵妄' },
  { time: '04:00', name: '镇静' },
  { time: '05:00', name: '交班' },
];

export function Dlc2CampaignPage() {
  const tr = useT();
  const navigate = useNavigate();

  return (
    <div className={s.root} key="campaign">
      <div className={s.campaign}>
        <h1 className={s.campaignTitle}>{tr('dlc2.campaignTitle')}</h1>
        <p className={s.campaignNote}>{tr('dlc2.campaignNote')}</p>
        <div className={s.actions}>
          <button type="button" className={s.enterBtn} onClick={() => navigate('/dlc2/battle')}>
            <span>{tr('dlc2.enter')}</span>
            <span aria-hidden="true">→</span>
          </button>
          <button type="button" className={s.ghostBtn} onClick={() => navigate('/dlc2/cover')}>
            {tr('dlc2.back')}
          </button>
        </div>
        <ol className={s.stageList}>
          {STAGES.map((stage, index) => (
            <li key={stage.time} className={s.stageRow} data-current={index === 0}>
              <span className={s.stageNo}>{String(index + 1).padStart(2, '0')}</span>
              <span>{stage.name}</span>
              <span className={s.stageMeta}>{stage.time}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}