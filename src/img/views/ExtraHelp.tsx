import React from 'react';
import { guides, type GuideGame } from '@src/constants/extraGuides';
import { RecordFrame, Grid } from './RecordFrame.js';

export default function ExtraHelp({ game, master = false }: { game: GuideGame; master?: boolean }) {
  const { title, description, groups } = guides[game];

  return (
    <RecordFrame game={game} title={title} caption={description} guide>
      {groups.map(([heading, ...items]) => (
        <React.Fragment key={heading}>
          <h2>{heading}</h2>
          <Grid cols={items.length === 3 ? 3 : 2}>
            {items.map(([name, cmd], i) => (
              <div
                className='box guideEntry'
                style={
                  items.length > 3 && items.length % 2 === 1 && i === items.length - 1
                    ? { gridColumn: '1 / -1', flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }
                    : undefined
                }
                key={cmd}
              >
                <small>{name}</small>
                <b>{cmd}</b>
              </div>
            ))}
          </Grid>
        </React.Fragment>
      ))}
      {game === 'bh2' && master && (
        <>
          <h2>主人管理</h2>
          <div className='box'>
            图鉴更新 · 图鉴强制更新 · 更新日志
            <br />
            仅私聊使用 /崩坏2cookie [UID] 完整Cookie · 删除cookie
          </div>
        </>
      )}
      {game === 'nxx' && (
        <div className='muted' style={{ marginTop: 20, fontSize: 19 }}>
          选择列表下方的编号查看详情。文章编号可在米游社分享链接中找到。
        </div>
      )}
      {game !== 'hna' && game !== 'nxx' && (
        <div className='muted' style={{ marginTop: 20, fontSize: 19 }}>
          UID 和序号请换成自己的信息。登录凭据仅限私聊发送。
        </div>
      )}
    </RecordFrame>
  );
}
