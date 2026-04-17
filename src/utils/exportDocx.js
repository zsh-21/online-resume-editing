import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  AlignmentType,
  Document,
  ImageRun,
  Packer,
  Paragraph,
  TextRun,
  convertMillimetersToTwip
} from 'docx';
import { resumeUiConfig } from '../config/resumeUiConfig';
import { getResumeIcon, iconToken } from './iconMap';
import {
  convertColorToDocxValue,
  convertFontSizeToDocxHalfPoint,
  getTitleLevels,
  isDocxBold
} from './titleStyle';

/**
 * 将 SVG 字符串转换为 PNG 二进制。
 * @param {string} svgMarkup SVG 字符串。
 * @param {number} width 宽度。
 * @param {number} height 高度。
 * @returns {Promise<ArrayBuffer>} PNG 数据。
 */
const svgToPngBuffer = async (svgMarkup, width, height) => {
  /** SVG Blob。 */
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
  /** Blob URL。 */
  const svgUrl = URL.createObjectURL(svgBlob);

  try {
    /** 图片对象。 */
    const image = new Image();

    await new Promise((resolve, reject) => {
      image.onload = resolve;
      image.onerror = () => reject(new Error('图标渲染失败。'));
      image.src = svgUrl;
    });

    /** 中转画布。 */
    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;

    /** 画布上下文。 */
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('图标转换失败，无法创建画布上下文。');
    }

    context.drawImage(image, 0, 0, width, height);

    /** PNG Blob。 */
    const pngBlob = await new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (!blob) {
          reject(new Error('图标转换为 PNG 失败。'));
          return;
        }
        resolve(blob);
      }, 'image/png');
    });

    return await pngBlob.arrayBuffer();
  } finally {
    URL.revokeObjectURL(svgUrl);
  }
};

/**
 * 通过图标键创建 DOCX 图标运行块。
 * @param {string} iconKey 图标键。
 * @param {number} size 图标尺寸。
 * @returns {Promise<ImageRun|null>} 图标块。
 */
const createIconRun = async (iconKey, size = 16) => {
  /** 图标组件。 */
  const IconComponent = getResumeIcon(iconKey);
  if (!IconComponent) {
    return null;
  }

  /** SVG 字符串。 */
  const svgMarkup = renderToStaticMarkup(
    React.createElement(IconComponent, {
      size,
      strokeWidth: iconToken.strokeWidth,
      color: iconToken.color,
      'aria-hidden': true
    })
  );

  /** PNG 二进制。 */
  const pngBuffer = await svgToPngBuffer(svgMarkup, size, size);

  return new ImageRun({
    data: pngBuffer,
    transformation: {
      width: size,
      height: size
    }
  });
};

/**
 * 创建空值安全文本。
 * @param {string} value 原始值。
 * @returns {string} 安全文本。
 */
const safeText = (value) => (value || '').trim();

/**
 * 基于标题配置创建 DOCX 文本样式。
 * @param {{fontSize:string,color:string,fontWeight:number}} styleConfig 标题样式配置。
 * @returns {{size:number,color:string,bold:boolean}} DOCX 样式。
 */
const createDocxTitleStyle = (styleConfig) => ({
  size: convertFontSizeToDocxHalfPoint(styleConfig.fontSize),
  color: convertColorToDocxValue(styleConfig.color),
  bold: isDocxBold(styleConfig.fontWeight)
});

/**
 * 创建带标题样式的 DOCX 文本运行块。
 * @param {string} text 文本内容。
 * @param {{fontSize:string,color:string,fontWeight:number}} styleConfig 标题样式配置。
 * @returns {TextRun} 运行块。
 */
const createStyledTextRun = (text, styleConfig) =>
  new TextRun({
    text,
    ...createDocxTitleStyle(styleConfig)
  });

/**
 * 创建普通文本运行块，避免无样式文本散落为裸对象。
 * @param {string} text 文本内容。
 * @returns {TextRun} 普通运行块。
 */
const createPlainTextRun = (text) => new TextRun({ text });

/**
 * 创建分节标题段落。
 * @param {string} title 标题。
 * @param {string} iconKey 图标键。
 * @param {{fontSize:string,color:string,fontWeight:number}} sectionTitleStyle 分节标题样式。
 * @returns {Promise<Paragraph>} 标题段落。
 */
const createSectionHeading = async (title, iconKey, sectionTitleStyle) => {
  /** 标题图标。 */
  const iconRun = await createIconRun(iconKey, 14);

  /** 标题子节点。 */
  const headingChildren = iconRun
    ? [iconRun, createStyledTextRun(`  ${title}`, sectionTitleStyle)]
    : [createStyledTextRun(`• ${title}`, sectionTitleStyle)];

  return new Paragraph({
    spacing: { before: 220, after: 120 },
    children: headingChildren
  });
};

/**
 * 构建 DOCX 文档。
 * @param {object} resumeData 简历数据。
 * @param {{ titleLevels?: Record<string, {fontSize:string,color:string,fontWeight:string|number}> }} options 导出配置。
 * @returns {Promise<Blob>} 文档 Blob。
 */
const buildResumeDocx = async (resumeData, options = {}) => {
  /** 归一化后的标题样式配置。 */
  const titleLevels = getTitleLevels({
    titleLevels: options.titleLevels ?? resumeUiConfig.typography?.titleLevels
  });
  /** 姓名。 */
  const name = safeText(resumeData.profile.name) || '匿名';
  /** 岗位。 */
  const jobTitle = safeText(resumeData.profile.jobTitle) || '前端开发工程师';

  /** 联系方式图标。 */
  const emailIcon = await createIconRun('email', 12);
  /** 电话图标。 */
  const phoneIcon = await createIconRun('phone', 12);
  /** 地点图标。 */
  const locationIcon = await createIconRun('location', 12);
  /** 链接图标。 */
  const linkIcon = await createIconRun('website', 12);

  /** 文档段落集合。 */
  const paragraphs = [];

  paragraphs.push(
    new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { after: 120 },
      children: [
        createStyledTextRun(name, titleLevels.headerName),
        createStyledTextRun(`\n${jobTitle}`, titleLevels.headerJobTitle)
      ]
    })
  );

  /** 联系信息行。 */
  const contactChildren = [];

  if (safeText(resumeData.profile.email)) {
    if (emailIcon) {
      contactChildren.push(emailIcon, createPlainTextRun(' '));
    }
    contactChildren.push(createPlainTextRun(resumeData.profile.email));
    contactChildren.push(createPlainTextRun('   '));
  }

  if (safeText(resumeData.profile.phone)) {
    if (phoneIcon) {
      contactChildren.push(phoneIcon, createPlainTextRun(' '));
    }
    contactChildren.push(createPlainTextRun(resumeData.profile.phone));
    contactChildren.push(createPlainTextRun('   '));
  }

  if (safeText(resumeData.profile.location)) {
    if (locationIcon) {
      contactChildren.push(locationIcon, createPlainTextRun(' '));
    }
    contactChildren.push(createPlainTextRun(resumeData.profile.location));
    contactChildren.push(createPlainTextRun('   '));
  }

  if (safeText(resumeData.profile.website)) {
    if (linkIcon) {
      contactChildren.push(linkIcon, createPlainTextRun(' '));
    }
    contactChildren.push(createPlainTextRun(resumeData.profile.website));
  }

  if (contactChildren.length > 0) {
    paragraphs.push(
      new Paragraph({
        alignment: AlignmentType.CENTER,
        spacing: { after: 200 },
        children: contactChildren
      })
    );
  }

  paragraphs.push(await createSectionHeading('个人总结', 'summary', titleLevels.sectionTitle));
  paragraphs.push(new Paragraph({ text: safeText(resumeData.summary), spacing: { after: 80 } }));

  paragraphs.push(await createSectionHeading('核心技能', 'skill', titleLevels.sectionTitle));
  resumeData.skills.forEach((skill) => {
    if (safeText(skill.description)) {
      paragraphs.push(
        new Paragraph({
          text: safeText(skill.description),
          bullet: { level: 0 },
          spacing: { after: 40 }
        })
      );
    }
  });

  paragraphs.push(await createSectionHeading('工作经历', 'experience', titleLevels.sectionTitle));
  resumeData.experiences.forEach((experience) => {
    /** 时间与地点信息。 */
    const period = `${safeText(experience.startDate)} - ${safeText(experience.endDate)} ${
      safeText(experience.location) ? `｜${safeText(experience.location)}` : ''
    }`;

    paragraphs.push(
      new Paragraph({
        spacing: { before: 80 },
        children: [
          createStyledTextRun(safeText(experience.company), titleLevels.entryPrimaryTitle),
          createPlainTextRun('｜'),
          createStyledTextRun(safeText(experience.role), titleLevels.entrySecondaryTitle)
        ]
      })
    );
    paragraphs.push(new Paragraph({ text: period, spacing: { after: 40 }, color: '6B7280' }));
    paragraphs.push(
      new Paragraph({
        text: `项目简介：${safeText(experience.projectSummary)}`,
        spacing: { after: 28 }
      })
    );
    paragraphs.push(
      new Paragraph({
        text: `核心职责与成果：${safeText(experience.responsibilityResults)}`,
        spacing: { after: 28 }
      })
    );
    paragraphs.push(
      new Paragraph({
        text: `技术栈：${safeText(experience.techStack)}`,
        spacing: { after: 40 },
        color: '6B7280'
      })
    );
  });

  paragraphs.push(await createSectionHeading('项目经历', 'project', titleLevels.sectionTitle));
  resumeData.projects.forEach((project) => {
    /** 项目时间信息。 */
    const period = `${safeText(project.startDate)} - ${safeText(project.endDate)}`;

    paragraphs.push(
      new Paragraph({
        spacing: { before: 80 },
        children: [
          createStyledTextRun(safeText(project.name), titleLevels.entryPrimaryTitle),
          createPlainTextRun('｜'),
          createStyledTextRun(safeText(project.role), titleLevels.entrySecondaryTitle)
        ]
      })
    );
    paragraphs.push(new Paragraph({ text: period, spacing: { after: 30 }, color: '6B7280' }));
    if (safeText(project.techStack)) {
      paragraphs.push(new Paragraph({ text: `技术栈：${safeText(project.techStack)}`, spacing: { after: 30 } }));
    }
    paragraphs.push(new Paragraph({ text: safeText(project.highlights), bullet: { level: 0 }, spacing: { after: 40 } }));
  });

  paragraphs.push(await createSectionHeading('教育背景', 'education', titleLevels.sectionTitle));
  resumeData.education.forEach((edu) => {
    /** 教育时间信息。 */
    const period = `${safeText(edu.startDate)} - ${safeText(edu.endDate)}`;

    paragraphs.push(
      new Paragraph({
        spacing: { before: 60 },
        children: [
          createStyledTextRun(safeText(edu.school), titleLevels.entrySecondaryTitle),
          createPlainTextRun(`｜${safeText(edu.major)}｜${safeText(edu.degree)}`)
        ]
      })
    );
    paragraphs.push(new Paragraph({ text: period, spacing: { after: 40 }, color: '6B7280' }));
  });

  paragraphs.push(await createSectionHeading('自我评价', 'summary', titleLevels.sectionTitle));
  paragraphs.push(new Paragraph({ text: safeText(resumeData.selfEvaluation), spacing: { after: 80 } }));

  /** 文档实例。 */
  const doc = new Document({
    sections: [
      {
        properties: {
          page: {
            margin: {
              top: convertMillimetersToTwip(12),
              right: convertMillimetersToTwip(12),
              bottom: convertMillimetersToTwip(12),
              left: convertMillimetersToTwip(12)
            }
          }
        },
        children: paragraphs
      }
    ]
  });

  return Packer.toBlob(doc);
};

/**
 * 导出 DOCX 文件。
 * @param {object} resumeData 简历数据。
 * @param {string} fileName 文件名。
 * @param {{ titleLevels?: Record<string, {fontSize:string,color:string,fontWeight:string|number}> }} options 导出配置。
 */
export const exportResumeDocx = async (resumeData, fileName, options = {}) => {
  /** 文档 Blob。 */
  const blob = await buildResumeDocx(resumeData, options);
  /** 下载链接。 */
  const url = URL.createObjectURL(blob);
  /** 下载节点。 */
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
};

export { buildResumeDocx };
