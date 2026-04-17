import React, { useMemo, useRef, useState } from 'react';
import { ResumeFormPanel } from './components/ResumeFormPanel';
import { ResumePreview } from './components/ResumePreview';
import { resumeUiConfig } from './config/resumeUiConfig';
import { useResumeState } from './hooks/useResumeState';
import { exportResumeDocx } from './utils/exportDocx';
import { exportResumePdf } from './utils/exportPdf';
import { buildExportFileName } from './utils/fileName';
import { buildTitleCssVariables, getTitleLevels } from './utils/titleStyle';

/**
 * 应用主组件。
 * @returns {JSX.Element} 根节点。
 */
function App() {
  /** 导出状态。 */
  const [isExporting, setIsExporting] = useState(false);
  /** 导出内容节点引用。 */
  const previewContentRef = useRef(null);
  /** 预览区锚点引用。 */
  const previewSectionRef = useRef(null);

  const {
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
    resetTitleLevels,
    resetResume
  } = useResumeState();

  /** 归一化后的标题样式配置。 */
  const normalizedTitleLevels = useMemo(() => getTitleLevels({ titleLevels }), [titleLevels]);

  /**
   * 页面样式变量。
   */
  const shellStyle = useMemo(
    () => ({
      '--layout-editor-fr': `${resumeUiConfig.layout.editorRatio}fr`,
      '--layout-preview-fr': `${resumeUiConfig.layout.previewRatio}fr`,
      '--editor-sticky-top': `${resumeUiConfig.layout.editorStickyTopPx}px`,
      '--header-gradient-start': resumeUiConfig.header.gradientStart,
      '--header-gradient-end': resumeUiConfig.header.gradientEnd,
      '--resume-page-width': `${resumeUiConfig.preview.paperWidthMm}mm`,
      '--resume-page-height': `${resumeUiConfig.preview.paperHeightMm}mm`,
      '--preview-page-gap': `${resumeUiConfig.preview.pageGapMm}mm`,
      '--top-banner-padding': `${resumeUiConfig.header.compactPaddingYRem * resumeUiConfig.header.heightScale}rem ${
        resumeUiConfig.header.compactPaddingXRem
      }rem`,
      '--resume-header-padding-top': `${resumeUiConfig.header.resumePaddingTopMm}mm`,
      '--resume-header-padding-bottom': `${resumeUiConfig.header.resumePaddingBottomMm}mm`,
      ...buildTitleCssVariables(normalizedTitleLevels)
    }),
    [normalizedTitleLevels]
  );

  /**
   * 导出 PDF。
   */
  const handleExportPdf = async () => {
    try {
      setIsExporting(true);
      await exportResumePdf(
        previewContentRef.current,
        buildExportFileName(resumeData.profile.name, resumeData.profile.jobTitle, 'pdf'),
        resumeUiConfig.pdf
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'PDF 导出失败，请稍后重试。');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * 导出 DOCX。
   */
  const handleExportDocx = async () => {
    try {
      setIsExporting(true);
      await exportResumeDocx(
        resumeData,
        buildExportFileName(resumeData.profile.name, resumeData.profile.jobTitle, 'docx'),
        {
          titleLevels: normalizedTitleLevels
        }
      );
    } catch (error) {
      window.alert(error instanceof Error ? error.message : 'DOCX 导出失败，请稍后重试。');
    } finally {
      setIsExporting(false);
    }
  };

  /**
   * 重置简历。
   */
  const handleReset = () => {
    const confirmed = window.confirm('确认恢复为默认模板吗？当前修改会被覆盖。');
    if (confirmed) {
      resetResume();
    }
  };

  /**
   * 快速跳转到预览区。
   */
  const handleJumpToPreview = () => {
    previewSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="page-shell" style={shellStyle}>
      <header className="top-banner">
        <div className="banner-copy">
          <h1>前端开发工程师简历 Playground</h1>
          <p>在线编辑、自动保存、导出 PDF/DOCX。</p>
        </div>
        <div className="toolbar-actions">
          <button type="button" onClick={handleJumpToPreview}>
            跳转预览
          </button>
          <button type="button" onClick={handleReset} disabled={isExporting}>
            重置模板
          </button>
          <button type="button" className="solid-btn" onClick={handleExportDocx} disabled={isExporting}>
            {isExporting ? '导出中...' : '下载 DOCX'}
          </button>
          <button type="button" className="solid-btn" onClick={handleExportPdf} disabled={isExporting}>
            {isExporting ? '导出中...' : '下载 PDF'}
          </button>
        </div>
      </header>

      <main className="main-grid">
        <section className="stack-panel editor-panel">
          <div className="panel-title-row">
            <h2>在线编辑区</h2>
          </div>
          <ResumeFormPanel
            resumeData={resumeData}
            titleLevels={titleLevels}
            updateProfileField={updateProfileField}
            updateSummary={updateSummary}
            updateSelfEvaluation={updateSelfEvaluation}
            updateTitleLevelField={updateTitleLevelField}
            addListItem={addListItem}
            updateListItemField={updateListItemField}
            removeListItem={removeListItem}
            moveListItem={moveListItem}
            resetTitleLevels={resetTitleLevels}
          />
        </section>

        <section className="stack-panel preview-panel" ref={previewSectionRef}>
          <div className="panel-title-row">
            <h2>实时预览区</h2>
          </div>
          <div className="preview-canvas">
            <ResumePreview resumeData={resumeData} contentRef={previewContentRef} />
          </div>
        </section>
      </main>
    </div>
  );
}

export default App;
