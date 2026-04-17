import React from 'react';

/**
 * 标题级别展示配置。
 */
const TITLE_STYLE_ITEMS = [
  {
    key: 'headerName',
    label: '姓名标题',
    description: '控制简历头部姓名的字号、颜色和字重。'
  },
  {
    key: 'headerJobTitle',
    label: '岗位标题',
    description: '控制简历头部岗位名称的字号、颜色和字重。'
  },
  {
    key: 'sectionTitle',
    label: '分节标题',
    description: '控制求职意向、工作经历等分节标题样式。'
  },
  {
    key: 'entryPrimaryTitle',
    label: '条目主标题',
    description: '控制工作/项目左侧主标题样式。'
  },
  {
    key: 'entrySecondaryTitle',
    label: '条目副标题',
    description: '控制工作/项目右侧副标题以及学校名称样式。'
  }
];

/**
 * 构建适用于颜色选择器的标准颜色值。
 * @param {string} value 原始颜色值。
 * @returns {string} 可用于 `input[type=color]` 的颜色值。
 */
const buildColorPickerValue = (value) => {
  /** 规整后的颜色文本。 */
  const normalizedValue = String(value || '').trim();

  if (/^#[0-9a-f]{6}$/i.test(normalizedValue)) {
    return normalizedValue;
  }

  if (/^#[0-9a-f]{3}$/i.test(normalizedValue)) {
    return `#${normalizedValue
      .slice(1)
      .split('')
      .map((char) => `${char}${char}`)
      .join('')}`;
  }

  return '#22314d';
};

/**
 * 标题样式编辑面板。
 * @param {{
 *  titleLevels: Record<string, {fontSize:string,color:string,fontWeight:string|number}>,
 *  updateTitleLevelField: (levelKey: string, field: string, value: string) => void,
 *  resetTitleLevels: () => void
 * }} props 组件参数。
 * @returns {JSX.Element} 面板节点。
 */
export const TitleStylePanel = ({ titleLevels, updateTitleLevelField, resetTitleLevels }) => (
  <section className="panel-section">
    <div className="section-header-line">
      <h3>标题样式</h3>
      <button type="button" onClick={resetTitleLevels}>
        恢复默认
      </button>
    </div>
    <p className="panel-helper-text">修改后会实时作用于预览区，PDF 与 DOCX 导出会继承同一套标题样式。</p>
    {TITLE_STYLE_ITEMS.map((item) => {
      /** 当前标题级别样式。 */
      const levelStyle = titleLevels[item.key];

      return (
        <article className="item-card title-style-card" key={item.key}>
          <div className="item-card-title">{item.label}</div>
          <p className="panel-helper-text title-style-description">{item.description}</p>
          <div className="split-row title-style-row">
            <label className="field-block">
              <span>字号</span>
              <input
                data-title-level={item.key}
                data-title-field="fontSize"
                value={levelStyle.fontSize}
                onChange={(event) => updateTitleLevelField(item.key, 'fontSize', event.target.value)}
                placeholder="例如：1rem"
              />
            </label>
            <label className="field-block">
              <span>字重</span>
              <input
                data-title-level={item.key}
                data-title-field="fontWeight"
                type="number"
                min="100"
                max="900"
                step="100"
                value={String(levelStyle.fontWeight)}
                onChange={(event) => updateTitleLevelField(item.key, 'fontWeight', event.target.value)}
                placeholder="例如：700"
              />
            </label>
          </div>
          <label className="field-block">
            <span>颜色</span>
            <div className="color-control-row">
              <input
                type="color"
                className="color-picker-input"
                value={buildColorPickerValue(levelStyle.color)}
                onChange={(event) => updateTitleLevelField(item.key, 'color', event.target.value)}
                aria-label={`${item.label}颜色选择器`}
              />
              <input
                data-title-level={item.key}
                data-title-field="color"
                value={levelStyle.color}
                onChange={(event) => updateTitleLevelField(item.key, 'color', event.target.value)}
                placeholder="例如：#22314d"
              />
            </div>
          </label>
        </article>
      );
    })}
  </section>
);
