import React from 'react';
import { TitleStylePanel } from './TitleStylePanel';

/**
 * 输入字段组件。
 * @param {{ label: string; value: string; onChange: (value: string) => void; placeholder?: string; multiline?: boolean }} props 组件参数。
 * @returns {JSX.Element} 输入节点。
 */
const Field = ({ label, value, onChange, placeholder, multiline = false }) => (
  <label className="field-block">
    <span>{label}</span>
    {multiline ? (
      <textarea value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    ) : (
      <input value={value} onChange={(event) => onChange(event.target.value)} placeholder={placeholder} />
    )}
  </label>
);

/**
 * 卡片工具栏。
 * @param {{ onMoveUp: () => void; onMoveDown: () => void; onDelete: () => void; canMoveUp: boolean; canMoveDown: boolean }} props 参数。
 * @returns {JSX.Element} 工具栏。
 */
const ItemTools = ({ onMoveUp, onMoveDown, onDelete, canMoveUp, canMoveDown }) => (
  <div className="item-tools">
    <button type="button" onClick={onMoveUp} disabled={!canMoveUp}>
      上移
    </button>
    <button type="button" onClick={onMoveDown} disabled={!canMoveDown}>
      下移
    </button>
    <button type="button" className="danger-btn" onClick={onDelete}>
      删除
    </button>
  </div>
);

/**
 * 简历编辑面板。
 * @param {object} props 组件参数。
 * @returns {JSX.Element} 表单节点。
 */
export const ResumeFormPanel = ({
  resumeData,
  titleLevels,
  updateProfileField,
  updateSummary,
  updateSelfEvaluation,
  updateTitleLevelField,
  addListItem,
  updateListItemField,
  removeListItem,
  moveListItem,
  resetTitleLevels
}) => (
  <div className="form-panel">
    <TitleStylePanel
      titleLevels={titleLevels}
      updateTitleLevelField={updateTitleLevelField}
      resetTitleLevels={resetTitleLevels}
    />

    <section className="panel-section">
      <h3>基础信息</h3>
      <Field label="姓名" value={resumeData.profile.name} onChange={(value) => updateProfileField('name', value)} />
      <Field label="岗位" value={resumeData.profile.jobTitle} onChange={(value) => updateProfileField('jobTitle', value)} />
      <Field label="邮箱" value={resumeData.profile.email} onChange={(value) => updateProfileField('email', value)} />
      <Field label="电话" value={resumeData.profile.phone} onChange={(value) => updateProfileField('phone', value)} />
      <Field
        label="所在地"
        value={resumeData.profile.location}
        onChange={(value) => updateProfileField('location', value)}
      />
      <Field
        label="个人网站"
        value={resumeData.profile.website}
        onChange={(value) => updateProfileField('website', value)}
      />
      <Field
        label="GitHub"
        value={resumeData.profile.github}
        onChange={(value) => updateProfileField('github', value)}
      />
    </section>

    <section className="panel-section">
      <h3>个人总结</h3>
      <Field multiline label="内容" value={resumeData.summary} onChange={updateSummary} />
    </section>

    <section className="panel-section">
      <div className="section-header-line">
        <h3>核心技能</h3>
        <button type="button" onClick={() => addListItem('skills')}>
          + 添加技能描述
        </button>
      </div>
      {resumeData.skills.map((skill, index) => (
        <article className="item-card" key={skill.id}>
          <div className="item-card-title">技能 #{index + 1}</div>
          <Field
            multiline
            label="技能描述"
            value={skill.description}
            onChange={(value) => updateListItemField('skills', skill.id, 'description', value)}
            placeholder="例如：熟悉 React 性能优化与工程化配置。"
          />
          <ItemTools
            canMoveUp={index > 0}
            canMoveDown={index < resumeData.skills.length - 1}
            onMoveUp={() => moveListItem('skills', skill.id, 'up')}
            onMoveDown={() => moveListItem('skills', skill.id, 'down')}
            onDelete={() => removeListItem('skills', skill.id)}
          />
        </article>
      ))}
    </section>

    <section className="panel-section">
      <div className="section-header-line">
        <h3>工作经历</h3>
        <button type="button" onClick={() => addListItem('experiences')}>
          + 添加经历
        </button>
      </div>
      {resumeData.experiences.map((item, index) => (
        <article className="item-card" key={item.id}>
          <div className="item-card-title">经历 #{index + 1}</div>
          <Field
            label="公司"
            value={item.company}
            onChange={(value) => updateListItemField('experiences', item.id, 'company', value)}
          />
          <Field
            label="岗位"
            value={item.role}
            onChange={(value) => updateListItemField('experiences', item.id, 'role', value)}
          />
          <div className="split-row">
            <Field
              label="开始时间"
              value={item.startDate}
              onChange={(value) => updateListItemField('experiences', item.id, 'startDate', value)}
            />
            <Field
              label="结束时间"
              value={item.endDate}
              onChange={(value) => updateListItemField('experiences', item.id, 'endDate', value)}
            />
          </div>
          <Field
            label="地点"
            value={item.location}
            onChange={(value) => updateListItemField('experiences', item.id, 'location', value)}
          />
          <Field
            multiline
            label="项目简介"
            value={item.projectSummary}
            onChange={(value) => updateListItemField('experiences', item.id, 'projectSummary', value)}
          />
          <Field
            multiline
            label="核心职责与成果"
            value={item.responsibilityResults}
            onChange={(value) => updateListItemField('experiences', item.id, 'responsibilityResults', value)}
          />
          <Field
            label="技术栈（文本）"
            value={item.techStack}
            onChange={(value) => updateListItemField('experiences', item.id, 'techStack', value)}
          />
          <ItemTools
            canMoveUp={index > 0}
            canMoveDown={index < resumeData.experiences.length - 1}
            onMoveUp={() => moveListItem('experiences', item.id, 'up')}
            onMoveDown={() => moveListItem('experiences', item.id, 'down')}
            onDelete={() => removeListItem('experiences', item.id)}
          />
        </article>
      ))}
    </section>

    <section className="panel-section">
      <div className="section-header-line">
        <h3>项目经历</h3>
        <button type="button" onClick={() => addListItem('projects')}>
          + 添加项目
        </button>
      </div>
      {resumeData.projects.map((item, index) => (
        <article className="item-card" key={item.id}>
          <div className="item-card-title">项目 #{index + 1}</div>
          <Field
            label="项目名称"
            value={item.name}
            onChange={(value) => updateListItemField('projects', item.id, 'name', value)}
          />
          <Field
            label="承担角色"
            value={item.role}
            onChange={(value) => updateListItemField('projects', item.id, 'role', value)}
          />
          <div className="split-row">
            <Field
              label="开始时间"
              value={item.startDate}
              onChange={(value) => updateListItemField('projects', item.id, 'startDate', value)}
            />
            <Field
              label="结束时间"
              value={item.endDate}
              onChange={(value) => updateListItemField('projects', item.id, 'endDate', value)}
            />
          </div>
          <Field
            label="技术栈"
            value={item.techStack}
            onChange={(value) => updateListItemField('projects', item.id, 'techStack', value)}
          />
          <Field
            multiline
            label="项目亮点"
            value={item.highlights}
            onChange={(value) => updateListItemField('projects', item.id, 'highlights', value)}
          />
          <ItemTools
            canMoveUp={index > 0}
            canMoveDown={index < resumeData.projects.length - 1}
            onMoveUp={() => moveListItem('projects', item.id, 'up')}
            onMoveDown={() => moveListItem('projects', item.id, 'down')}
            onDelete={() => removeListItem('projects', item.id)}
          />
        </article>
      ))}
    </section>

    <section className="panel-section">
      <div className="section-header-line">
        <h3>教育背景</h3>
        <button type="button" onClick={() => addListItem('education')}>
          + 添加教育
        </button>
      </div>
      {resumeData.education.map((item, index) => (
        <article className="item-card" key={item.id}>
          <div className="item-card-title">教育 #{index + 1}</div>
          <Field
            label="学校"
            value={item.school}
            onChange={(value) => updateListItemField('education', item.id, 'school', value)}
          />
          <Field
            label="专业"
            value={item.major}
            onChange={(value) => updateListItemField('education', item.id, 'major', value)}
          />
          <Field
            label="学历"
            value={item.degree}
            onChange={(value) => updateListItemField('education', item.id, 'degree', value)}
          />
          <div className="split-row">
            <Field
              label="开始时间"
              value={item.startDate}
              onChange={(value) => updateListItemField('education', item.id, 'startDate', value)}
            />
            <Field
              label="结束时间"
              value={item.endDate}
              onChange={(value) => updateListItemField('education', item.id, 'endDate', value)}
            />
          </div>
          <ItemTools
            canMoveUp={index > 0}
            canMoveDown={index < resumeData.education.length - 1}
            onMoveUp={() => moveListItem('education', item.id, 'up')}
            onMoveDown={() => moveListItem('education', item.id, 'down')}
            onDelete={() => removeListItem('education', item.id)}
          />
        </article>
      ))}
    </section>

    <section className="panel-section">
      <h3>自我评价</h3>
      <Field multiline label="内容" value={resumeData.selfEvaluation} onChange={updateSelfEvaluation} />
    </section>
  </div>
);
