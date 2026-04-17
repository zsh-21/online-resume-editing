import React, { useEffect, useRef, useState } from 'react';
import { getResumeIcon, iconToken } from '../utils/iconMap';
import { createResumeBlocks, paginateResumeContent } from '../utils/paginateResume';

/**
 * 测量节点的外部总高度，确保将上下外边距一并计入分页计算。
 * @param {HTMLElement} element 待测量节点。
 * @returns {number} 节点真实占用高度。
 */
const measureElementOuterHeight = (element) => {
  /** 当前节点计算样式。 */
  const computedStyle = window.getComputedStyle(element);
  /** 节点本体高度。 */
  const rectHeight = element.getBoundingClientRect().height;
  /** 上外边距。 */
  const marginTop = Number.parseFloat(computedStyle.marginTop) || 0;
  /** 下外边距。 */
  const marginBottom = Number.parseFloat(computedStyle.marginBottom) || 0;

  return rectHeight + marginTop + marginBottom;
};

/**
 * 计算内容区真正可用于放置块内容的高度，需要扣除上下内边距。
 * @param {HTMLElement} element 内容容器节点。
 * @returns {number} 可用内容高度。
 */
const measureContentCapacity = (element) => {
  /** 当前容器计算样式。 */
  const computedStyle = window.getComputedStyle(element);
  /** 容器总高度。 */
  const rectHeight = element.getBoundingClientRect().height;
  /** 上内边距。 */
  const paddingTop = Number.parseFloat(computedStyle.paddingTop) || 0;
  /** 下内边距。 */
  const paddingBottom = Number.parseFloat(computedStyle.paddingBottom) || 0;

  return rectHeight - paddingTop - paddingBottom;
};

/**
 * 分节标题组件。
 * @param {{ iconKey: string; title: string }} props 组件参数。
 * @returns {JSX.Element} 标题节点。
 */
const SectionTitle = ({ iconKey, title }) => {
  /** 当前分节图标组件。 */
  const Icon = getResumeIcon(iconKey);

  return (
    <h3 className="resume-section-title">
      {Icon ? (
        <Icon
          size={iconToken.size}
          strokeWidth={iconToken.strokeWidth}
          color={iconToken.color}
          aria-label={`${title}图标`}
        />
      ) : (
        <span className="icon-fallback" aria-label="图标缺失">
          ●
        </span>
      )}
      <span className="resume-section-title-text">{title}</span>
    </h3>
  );
};

/**
 * 头部联系方式项组件。
 * @param {{ iconKey: string; text: string }} props 组件参数。
 * @returns {JSX.Element | null} 联系方式节点。
 */
const HeaderMetaItem = ({ iconKey, text }) => {
  if (!text?.trim()) {
    return null;
  }

  /** 当前联系信息图标组件。 */
  const Icon = getResumeIcon(iconKey);

  return (
    <li className="contact-item">
      {Icon ? (
        <Icon
          size={14}
          strokeWidth={iconToken.strokeWidth}
          color={iconToken.color}
          aria-label={`${iconKey}图标`}
        />
      ) : (
        <span className="icon-fallback">●</span>
      )}
      <span>{text}</span>
    </li>
  );
};

/**
 * 渲染第一页头部区域。
 * @param {object} profile 基础信息。
 * @returns {JSX.Element} 头部节点。
 */
const renderHeader = (profile) => (
  <header className="resume-header">
    <h1 className="resume-header-name">{profile.name || '匿名候选人'}</h1>
    <h2 className="resume-header-job-title">{profile.jobTitle || '前端开发工程师'}</h2>
    <ul className="contact-list">
      <HeaderMetaItem iconKey="email" text={profile.email} />
      <HeaderMetaItem iconKey="phone" text={profile.phone} />
      <HeaderMetaItem iconKey="location" text={profile.location} />
      <HeaderMetaItem iconKey="website" text={profile.website} />
      <HeaderMetaItem iconKey="github" text={profile.github} />
    </ul>
  </header>
);

/**
 * 渲染单个内容块。
 * @param {object} block 内容块。
 * @returns {JSX.Element | null} 渲染结果。
 */
const renderBlock = (block) => {
  switch (block.kind) {
    case 'sectionTitle':
      return <SectionTitle iconKey={block.iconKey} title={block.title} />;
    case 'paragraph':
      return <p className={block.muted ? 'muted-text' : ''}>{block.text}</p>;
    case 'skillItem':
      return (
        <ul className="skill-dot-list">
          <li>
            <span>{block.text}</span>
          </li>
        </ul>
      );
    case 'timelineHeading':
      return (
        <div className="timeline-title-row">
          <strong className="resume-entry-primary-title">{block.left}</strong>
          <span className="resume-entry-secondary-title">{block.right}</span>
        </div>
      );
    case 'simpleTitle':
      return <strong className="simple-title-text resume-entry-secondary-title">{block.text}</strong>;
    default:
      return null;
  }
};

/**
 * 创建用于测量高度的临时 DOM 节点。
 * @param {Document} doc 文档对象。
 * @param {object} block 内容块。
 * @returns {HTMLElement} 测量节点。
 */
const createMeasureNode = (doc, block) => {
  /** 包裹节点，用于复用正式渲染时的块级样式。 */
  const wrapper = doc.createElement('div');
  wrapper.className = `resume-block resume-block-${block.kind}`;

  if (block.kind === 'sectionTitle') {
    /** 分节标题节点。 */
    const title = doc.createElement('h3');
    title.className = 'resume-section-title';
    /** 标题文本节点。 */
    const text = doc.createElement('span');
    text.className = 'resume-section-title-text';
    text.textContent = block.title;
    title.appendChild(text);
    wrapper.appendChild(title);
    return wrapper;
  }

  if (block.kind === 'paragraph') {
    /** 段落节点。 */
    const paragraph = doc.createElement('p');
    if (block.muted) {
      paragraph.className = 'muted-text';
    }
    paragraph.textContent = block.text;
    wrapper.appendChild(paragraph);
    return wrapper;
  }

  if (block.kind === 'skillItem') {
    /** 技能列表节点。 */
    const list = doc.createElement('ul');
    list.className = 'skill-dot-list';
    /** 技能项节点。 */
    const item = doc.createElement('li');
    /** 技能文本节点。 */
    const text = doc.createElement('span');
    text.textContent = block.text;
    item.appendChild(text);
    list.appendChild(item);
    wrapper.appendChild(list);
    return wrapper;
  }

  if (block.kind === 'timelineHeading') {
    /** 时间线标题行节点。 */
    const row = doc.createElement('div');
    row.className = 'timeline-title-row';
    /** 左侧主标题节点。 */
    const left = doc.createElement('strong');
    left.className = 'resume-entry-primary-title';
    left.textContent = block.left;
    /** 右侧附属信息节点。 */
    const right = doc.createElement('span');
    right.className = 'resume-entry-secondary-title';
    right.textContent = block.right;
    row.append(left, right);
    wrapper.appendChild(row);
    return wrapper;
  }

  if (block.kind === 'simpleTitle') {
    /** 简单标题节点。 */
    const title = doc.createElement('strong');
    title.className = 'simple-title-text resume-entry-secondary-title';
    title.textContent = block.text;
    wrapper.appendChild(title);
  }

  return wrapper;
};

/**
 * 简历预览组件。
 * @param {{ resumeData: object; contentRef?: import('react').RefObject<HTMLElement> }} props 组件参数。
 * @returns {JSX.Element} 预览节点。
 */
export const ResumePreview = ({ resumeData, contentRef }) => {
  /** 本地预览根节点引用。 */
  const localPagesRootRef = useRef(null);
  /** 实际使用的预览根节点引用。 */
  const pagesRootRef = contentRef ?? localPagesRootRef;
  /** 首屏测量容器引用。 */
  const firstMeasureContentRef = useRef(null);
  /** 常规页测量容器引用。 */
  const regularMeasureContentRef = useRef(null);
  /** 分页结果。 */
  const [pages, setPages] = useState([]);

  useEffect(() => {
    /** 首屏测量容器节点。 */
    const firstMeasureContent = firstMeasureContentRef.current;
    /** 常规页测量容器节点。 */
    const regularMeasureContent = regularMeasureContentRef.current;

    if (!firstMeasureContent || !regularMeasureContent) {
      return;
    }

    /** 顺序内容块集合。 */
    const blocks = createResumeBlocks(resumeData);
    /** 高度缓存，避免重复测量相同块导致不必要的抖动与耗时。 */
    const heightCache = new Map();

    /**
     * 测量单个块真实占用高度。
     * @param {object} block 内容块。
     * @returns {number} 节点高度。
     */
    const measureHeight = (block) => {
      /** 当前块缓存键。 */
      const cacheKey = JSON.stringify(block);
      if (heightCache.has(cacheKey)) {
        return heightCache.get(cacheKey);
      }

      /** 临时测量节点。 */
      const measureNode = createMeasureNode(document, block);
      regularMeasureContent.appendChild(measureNode);
      /** 包含上下外边距的真实高度。 */
      const measuredHeight = measureElementOuterHeight(measureNode);
      regularMeasureContent.removeChild(measureNode);
      heightCache.set(cacheKey, measuredHeight);

      return measuredHeight;
    };

    /** 首屏可放置内容的真实容量。 */
    const firstPageCapacity = measureContentCapacity(firstMeasureContent);
    /** 常规页可放置内容的真实容量。 */
    const pageCapacity = measureContentCapacity(regularMeasureContent);

    setPages(
      paginateResumeContent(blocks, measureHeight, firstPageCapacity, pageCapacity, {
        headingKeepWithNextPx: 36
      })
    );
  }, [resumeData]);

  return (
    <>
      <div className="resume-pages" ref={pagesRootRef} aria-label="A4 分页预览">
        {pages.map((page, pageIndex) => (
          <article className="resume-export-page resume-page-sheet" key={page.id}>
            {pageIndex === 0 ? renderHeader(resumeData.profile) : null}
            <div className="resume-page-content">
              <span className="resume-page-index">第 {pageIndex + 1} 页</span>
              {page.blocks.map((block) => (
                <div className={`resume-block resume-block-${block.kind}`} key={block.id}>
                  {renderBlock(block)}
                </div>
              ))}
            </div>
          </article>
        ))}
      </div>

      <div className="resume-measure-host" aria-hidden="true">
        <article className="resume-page-sheet measure-sheet">
          {renderHeader(resumeData.profile)}
          <div className="resume-page-content" ref={firstMeasureContentRef} />
        </article>
        <article className="resume-page-sheet measure-sheet">
          <div className="resume-page-content" ref={regularMeasureContentRef} />
        </article>
      </div>
    </>
  );
};
