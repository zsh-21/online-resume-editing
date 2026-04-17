import { useCallback, useEffect, useMemo, useState } from 'react';
import { RESUME_STORAGE_VERSION, defaultResumeData } from '../data/defaultResume';
import { defaultTitleLevels, getTitleLevels } from '../utils/titleStyle';

/**
 * 本地存储键。
 */
const RESUME_STORAGE_KEY = 'resume_playground_data';

/**
 * 深拷贝工具。
 * @param {any} value 原始值。
 * @returns {any} 拷贝值。
 */
const clone = (value) => JSON.parse(JSON.stringify(value));

/**
 * 创建唯一 ID。
 * @param {string} prefix 前缀。
 * @returns {string} 唯一标识。
 */
const createId = (prefix) => `${prefix}_${Math.random().toString(36).slice(2, 10)}`;

/**
 * 构建默认标题样式配置。
 * @returns {Record<string, {fontSize:string,color:string,fontWeight:number}>} 默认标题样式。
 */
const buildDefaultTitleLevels = () => getTitleLevels({ titleLevels: clone(defaultTitleLevels) });

/**
 * 将旧版技能结构迁移为描述结构。
 * @param {any[]} skills 原技能数组。
 * @returns {Array<{id:string,description:string}>} 新技能数组。
 */
const migrateSkills = (skills) => {
  if (!Array.isArray(skills)) {
    return [];
  }

  return skills.map((skill) => {
    /** 旧版名称。 */
    const oldName = typeof skill?.name === 'string' ? skill.name.trim() : '';
    /** 旧版等级。 */
    const oldLevel = typeof skill?.level === 'string' ? skill.level.trim() : '';
    /** 新版描述。 */
    const description =
      typeof skill?.description === 'string' && skill.description.trim()
        ? skill.description.trim()
        : `${oldName}${oldLevel ? `（${oldLevel}）` : ''}`.trim();

    return {
      id: typeof skill?.id === 'string' && skill.id ? skill.id : createId('skill'),
      description
    };
  });
};

/**
 * 将旧版工作经历结构迁移为新结构。
 * @param {any[]} experiences 原工作经历数组。
 * @returns {Array<object>} 新工作经历数组。
 */
const migrateExperiences = (experiences) => {
  if (!Array.isArray(experiences)) {
    return [];
  }

  return experiences.map((experience) => {
    /** 旧版亮点文本。 */
    const legacyHighlights = typeof experience?.highlights === 'string' ? experience.highlights.trim() : '';

    return {
      id: typeof experience?.id === 'string' && experience.id ? experience.id : createId('exp'),
      company: typeof experience?.company === 'string' ? experience.company : '',
      role: typeof experience?.role === 'string' ? experience.role : '',
      startDate: typeof experience?.startDate === 'string' ? experience.startDate : '',
      endDate: typeof experience?.endDate === 'string' ? experience.endDate : '',
      location: typeof experience?.location === 'string' ? experience.location : '',
      projectSummary: typeof experience?.projectSummary === 'string' ? experience.projectSummary : '',
      responsibilityResults:
        typeof experience?.responsibilityResults === 'string' && experience.responsibilityResults.trim()
          ? experience.responsibilityResults
          : legacyHighlights,
      techStack: typeof experience?.techStack === 'string' ? experience.techStack : ''
    };
  });
};

/**
 * 迁移并修正本地简历数据。
 * @param {any} payload 原始数据。
 * @returns {object} 可用简历数据。
 */
const migrateResumePayload = (payload) => {
  /** 合并后的数据骨架。 */
  const merged = {
    ...clone(defaultResumeData),
    ...(payload ?? {}),
    profile: {
      ...clone(defaultResumeData.profile),
      ...(payload?.profile ?? {})
    }
  };

  merged.skills = migrateSkills(payload?.skills ?? merged.skills);
  merged.experiences = migrateExperiences(payload?.experiences ?? merged.experiences);

  return merged;
};

/**
 * 反序列化本地数据。
 * @returns {{resumeData: object, titleLevels: Record<string, {fontSize:string,color:string,fontWeight:number}>} | null} 可用状态。
 */
const deserializeResume = () => {
  /** 本地原始字符串。 */
  const raw = window.localStorage.getItem(RESUME_STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    /** 解析后的对象。 */
    const parsed = JSON.parse(raw);
    if (parsed?.version !== RESUME_STORAGE_VERSION || !parsed?.payload) {
      return null;
    }

    /** 已存储的标题样式。 */
    const storedTitleLevels =
      parsed?.appearance?.titleLevels ?? parsed?.uiConfig?.titleLevels ?? parsed?.payload?.appearance?.titleLevels;

    return {
      resumeData: migrateResumePayload(parsed.payload),
      titleLevels: getTitleLevels({ titleLevels: storedTitleLevels })
    };
  } catch {
    return null;
  }
};

/**
 * 序列化并存储简历数据与页面样式配置。
 * @param {object} data 简历数据。
 * @param {Record<string, {fontSize:string,color:string,fontWeight:string|number}>} titleLevels 标题样式配置。
 */
const serializeResume = (data, titleLevels) => {
  /** 待存储对象。 */
  const storageData = {
    version: RESUME_STORAGE_VERSION,
    payload: data,
    appearance: {
      titleLevels
    }
  };

  window.localStorage.setItem(RESUME_STORAGE_KEY, JSON.stringify(storageData));
};

/**
 * 生成列表默认项。
 * @param {string} listKey 列表键。
 * @returns {object} 默认项。
 */
const buildDefaultListItem = (listKey) => {
  switch (listKey) {
    case 'skills':
      return { id: createId('skill'), description: '' };
    case 'experiences':
      return {
        id: createId('exp'),
        company: '',
        role: '',
        startDate: '',
        endDate: '',
        location: '',
        projectSummary: '',
        responsibilityResults: '',
        techStack: ''
      };
    case 'projects':
      return {
        id: createId('project'),
        name: '',
        role: '',
        startDate: '',
        endDate: '',
        techStack: '',
        highlights: ''
      };
    case 'education':
      return {
        id: createId('edu'),
        school: '',
        major: '',
        degree: '',
        startDate: '',
        endDate: ''
      };
    default:
      return { id: createId('item') };
  }
};

/**
 * 简历状态管理 Hook。
 * @returns {{
 *  resumeData: object,
 *  titleLevels: Record<string, {fontSize:string,color:string,fontWeight:string|number}>,
 *  updateProfileField: (field: string, value: string) => void,
 *  updateSummary: (value: string) => void,
 *  updateSelfEvaluation: (value: string) => void,
 *  updateTitleLevelField: (levelKey: string, field: string, value: string) => void,
 *  addListItem: (listKey: string) => void,
 *  updateListItemField: (listKey: string, id: string, field: string, value: string) => void,
 *  removeListItem: (listKey: string, id: string) => void,
 *  moveListItem: (listKey: string, id: string, direction: 'up'|'down') => void,
 *  resetTitleLevels: () => void,
 *  resetResume: () => void
 * }} 状态与操作集合。
 */
export const useResumeState = () => {
  /** 初始状态。 */
  const initialState = useMemo(() => {
    /** 存储数据。 */
    const stored = deserializeResume();

    return (
      stored ?? {
        resumeData: clone(defaultResumeData),
        titleLevels: buildDefaultTitleLevels()
      }
    );
  }, []);

  /** 简历主状态。 */
  const [resumeData, setResumeData] = useState(initialState.resumeData);
  /** 标题样式状态。 */
  const [titleLevels, setTitleLevels] = useState(initialState.titleLevels);

  useEffect(() => {
    serializeResume(resumeData, titleLevels);
  }, [resumeData, titleLevels]);

  /**
   * 更新 profile 字段。
   */
  const updateProfileField = useCallback((field, value) => {
    setResumeData((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        [field]: value
      }
    }));
  }, []);

  /**
   * 更新总结。
   */
  const updateSummary = useCallback((value) => {
    setResumeData((prev) => ({ ...prev, summary: value }));
  }, []);

  /**
   * 更新自我评价。
   */
  const updateSelfEvaluation = useCallback((value) => {
    setResumeData((prev) => ({ ...prev, selfEvaluation: value }));
  }, []);

  /**
   * 更新标题样式字段。
   */
  const updateTitleLevelField = useCallback((levelKey, field, value) => {
    setTitleLevels((prev) => ({
      ...prev,
      [levelKey]: {
        ...(prev[levelKey] ?? buildDefaultTitleLevels()[levelKey]),
        [field]: value
      }
    }));
  }, []);

  /**
   * 新增列表项。
   */
  const addListItem = useCallback((listKey) => {
    setResumeData((prev) => ({
      ...prev,
      [listKey]: [...prev[listKey], buildDefaultListItem(listKey)]
    }));
  }, []);

  /**
   * 更新列表项字段。
   */
  const updateListItemField = useCallback((listKey, id, field, value) => {
    setResumeData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value
            }
          : item
      )
    }));
  }, []);

  /**
   * 删除列表项。
   */
  const removeListItem = useCallback((listKey, id) => {
    setResumeData((prev) => ({
      ...prev,
      [listKey]: prev[listKey].filter((item) => item.id !== id)
    }));
  }, []);

  /**
   * 移动列表项。
   */
  const moveListItem = useCallback((listKey, id, direction) => {
    setResumeData((prev) => {
      /** 当前列表。 */
      const list = [...prev[listKey]];
      /** 当前索引。 */
      const currentIndex = list.findIndex((item) => item.id === id);
      if (currentIndex < 0) {
        return prev;
      }

      /** 目标索引。 */
      const targetIndex = direction === 'up' ? currentIndex - 1 : currentIndex + 1;
      if (targetIndex < 0 || targetIndex >= list.length) {
        return prev;
      }

      /** 交换元素。 */
      [list[currentIndex], list[targetIndex]] = [list[targetIndex], list[currentIndex]];

      return {
        ...prev,
        [listKey]: list
      };
    });
  }, []);

  /**
   * 仅重置标题样式配置。
   */
  const resetTitleLevels = useCallback(() => {
    setTitleLevels(buildDefaultTitleLevels());
  }, []);

  /**
   * 重置简历数据和标题样式。
   */
  const resetResume = useCallback(() => {
    setResumeData(clone(defaultResumeData));
    setTitleLevels(buildDefaultTitleLevels());
  }, []);

  return {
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
  };
};

export { RESUME_STORAGE_KEY, deserializeResume, serializeResume, migrateResumePayload };
