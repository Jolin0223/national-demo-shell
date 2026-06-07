import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  BookOpen,
  Check,
  ChevronDown,
  Copy,
  FilePlus2,
  FolderTree,
  Play,
  Plus,
  Search,
  Settings,
  Tags,
  Trash2,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import './styles.css';

type Scene =
  | 'resources'
  | 'collected'
  | 'tagAdmin'
  | 'insert'
  | 'teach'
  | 'report';

type ResourceScope = '集团资源' | '校本资源' | '个人资源';
type WorkbenchScope = 'group' | 'school';
type CollectTarget = 'group' | 'school' | 'personal';
type InsertStep =
  | 'list'
  | 'editor'
  | 'library'
  | 'inserted'
  | 'teaching'
  | 'student'
  | 'reportEntry'
  | 'reportOpen';

const scopeAssets: Record<WorkbenchScope, { entry: string; menu: string; label: string }> = {
  group: {
    entry: `${import.meta.env.BASE_URL}assets/workbench-group-resource-entry.png`,
    menu: `${import.meta.env.BASE_URL}assets/workbench-group-card-menu.png`,
    label: '集团资源',
  },
  school: {
    entry: `${import.meta.env.BASE_URL}assets/workbench-school-resource-entry.png`,
    menu: `${import.meta.env.BASE_URL}assets/workbench-school-card-menu.png`,
    label: '校本资源',
  },
};

const isLocalShell = ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
const shellBaseUrl = `${window.location.origin}${window.location.pathname.startsWith('/demo') ? '/demo' : ''}`;
const defaultPlatformUrl = isLocalShell
  ? 'http://localhost:5173'
  : 'https://coursewareagent.chenjialing.cn';

const SHELL_URL = (import.meta.env.VITE_SHELL_URL || shellBaseUrl).replace(/\/$/, '');
const PLATFORM_URL = (import.meta.env.VITE_PLATFORM_URL || defaultPlatformUrl).replace(/\/$/, '');
const shellPath = (path: string) => `${SHELL_URL}${path}`;

const getProductionPlatformUrl = (scope: WorkbenchScope) => {
  const returnTo = encodeURIComponent(`${SHELL_URL}/?scene=collected&scope=${scope}`);
  return `${PLATFORM_URL}/?returnTo=${returnTo}`;
};

const getEditProductionUrl = (scope: WorkbenchScope) => {
  const returnTo = `${SHELL_URL}/?scene=collected&scope=${scope}`;
  const params = new URLSearchParams({
    mode: 'edit',
    conversationId: 'demo-published-game-1',
    resourceId: 'AI-DEMO-0001',
    returnTo,
  });
  return `${PLATFORM_URL}/?${params.toString()}`;
};

const sceneMeta: { key: Scene; label: string; description: string }[] = [
  { key: 'resources', label: '资源入口', description: '三类资源栏目新增 AI 互动课件入口' },
  { key: 'collected', label: '资源沉淀', description: '发布后回流资源卡片，重点演示收录到' },
  { key: 'tagAdmin', label: '标签权限', description: '校本标签按权限开放维护' },
  { key: 'insert', label: '插入课件', description: '生产资源与收录资源均可搜索插入' },
  { key: 'teach', label: '大小屏', description: '大屏下发，小屏语音作答与评测' },
  { key: 'report', label: '课后报告', description: '生成个性化学情报告' },
];

const scopes: ResourceScope[] = ['集团资源', '校本资源', '个人资源'];
const schools = ['北京学校', '上海学校', '广州学校', '武汉学校', '天津学校', '西安学校', '南京学校', '深圳学校'];
const tags = ['三年级上', '数学', '加减乘除', '语音表达', '校本精选', 'AI互动课件'];
const subjects = ['语文', '数学', '英语', '创客', '美术', '思辨与口才', '系统工具'];

type TagNode = {
  id: string;
  name: string;
  used?: boolean;
  resourceCount?: number;
  children?: TagNode[];
};

const initialSchoolTags: TagNode[] = [
  {
    id: 'SCH-MATH-001',
    name: '数与运算',
    used: true,
    resourceCount: 1,
    children: [
      { id: 'SCH-MATH-001-001', name: '整数认识', used: true, resourceCount: 2 },
      {
        id: 'SCH-MATH-001-002',
        name: '加减乘除',
        used: true,
        resourceCount: 3,
        children: [
          { id: 'SCH-MATH-001-002-001', name: '两位数加减法' },
          { id: 'SCH-MATH-001-002-002', name: '表内乘除法', used: true, resourceCount: 4 },
        ],
      },
      { id: 'SCH-MATH-001-003', name: '混合运算' },
    ],
  },
  {
    id: 'SCH-MATH-002',
    name: '图形与几何',
    children: [
      { id: 'SCH-MATH-002-001', name: '平面图形' },
      { id: 'SCH-MATH-002-002', name: '周长与面积', used: true, resourceCount: 5 },
    ],
  },
  {
    id: 'SCH-MATH-003',
    name: '解决问题',
    children: [
      { id: 'SCH-MATH-003-001', name: '应用题建模' },
      { id: 'SCH-MATH-003-002', name: '数量关系', used: true, resourceCount: 2 },
    ],
  },
];

const cloneTags = (nodes: TagNode[]): TagNode[] => nodes.map(node => ({
  ...node,
  children: node.children ? cloneTags(node.children) : undefined,
}));

const isInsertStep = (value: string | null): value is InsertStep => (
  value === 'list'
  || value === 'editor'
  || value === 'library'
  || value === 'inserted'
  || value === 'teaching'
  || value === 'student'
  || value === 'reportEntry'
  || value === 'reportOpen'
);

const hasUsedTag = (node: TagNode): boolean => Boolean(node.used || node.children?.some(hasUsedTag));

const makeTagId = (parentId: string | null, siblings: TagNode[]) => {
  const suffix = String(siblings.length + 1).padStart(3, '0');
  return parentId ? `${parentId}-${suffix}` : `SCH-CUSTOM-${suffix}`;
};

const updateTree = (
  nodes: TagNode[],
  targetId: string,
  updater: (node: TagNode, siblings: TagNode[], index: number) => TagNode[] | null,
): TagNode[] => {
  const directIndex = nodes.findIndex(node => node.id === targetId);
  if (directIndex >= 0) {
    const result = updater(nodes[directIndex], nodes, directIndex);
    return result || nodes;
  }
  return nodes.map(node => ({
    ...node,
    children: node.children ? updateTree(node.children, targetId, updater) : undefined,
  }));
};

const removeNode = (nodes: TagNode[], targetId: string): { next: TagNode[]; removed?: TagNode } => {
  for (let i = 0; i < nodes.length; i += 1) {
    if (nodes[i].id === targetId) {
      return { next: nodes.filter(node => node.id !== targetId), removed: nodes[i] };
    }
    if (nodes[i].children) {
      const childResult = removeNode(nodes[i].children!, targetId);
      if (childResult.removed) {
        const next = [...nodes];
        next[i] = { ...nodes[i], children: childResult.next };
        return { next, removed: childResult.removed };
      }
    }
  }
  return { next: nodes };
};

const appendChild = (nodes: TagNode[], targetId: string, child: TagNode): TagNode[] => (
  nodes.map(node => {
    if (node.id === targetId) {
      return { ...node, children: [...(node.children || []), child] };
    }
    return {
      ...node,
      children: node.children ? appendChild(node.children, targetId, child) : undefined,
    };
  })
);

const findTagPath = (
  nodes: TagNode[],
  matcher: (node: TagNode) => boolean,
  path: TagNode[] = [],
): TagNode[] | null => {
  for (const node of nodes) {
    const nextPath = [...path, node];
    if (matcher(node)) return nextPath;
    if (node.children) {
      const childPath = findTagPath(node.children, matcher, nextPath);
      if (childPath) return childPath;
    }
  }
  return null;
};

function App() {
  const initialScene = useMemo(() => {
    const param = new URLSearchParams(window.location.search).get('scene') as Scene | null;
    return sceneMeta.some(item => item.key === param) ? param! : 'resources';
  }, []);
  const initialScope = useMemo<WorkbenchScope>(() => {
    const param = new URLSearchParams(window.location.search).get('scope');
    return param === 'school' ? 'school' : 'group';
  }, []);
  const initialInsertStep = useMemo<InsertStep>(() => {
    const params = new URLSearchParams(window.location.search);
    const step = params.get('step');
    if (isInsertStep(step)) return step;
    const scene = params.get('scene');
    if (scene === 'teach') return 'teaching';
    if (scene === 'report') return 'reportEntry';
    return 'list';
  }, []);
  const [scene, setScene] = useState<Scene>(initialScene);
  const [workbenchScope, setWorkbenchScope] = useState<WorkbenchScope>(initialScope);
  const [activeScope, setActiveScope] = useState<ResourceScope>('校本资源');
  const [collectOpen, setCollectOpen] = useState(false);
  const [collected, setCollected] = useState(initialScene === 'collected');
  const [tagDrawerOpen, setTagDrawerOpen] = useState(false);
  const [cardMenuOpen, setCardMenuOpen] = useState(false);
  const [coursewareEditorOpen, setCoursewareEditorOpen] = useState(
    initialInsertStep !== 'list',
  );
  const [gameLibraryOpen, setGameLibraryOpen] = useState(
    initialInsertStep === 'library',
  );
  const [insertStep, setInsertStep] = useState<InsertStep>(initialInsertStep);
  const [toastText, setToastText] = useState('');

  const showToast = (text: string) => {
    setToastText(text);
    window.setTimeout(() => setToastText(''), 1600);
  };

  const jumpScene = (next: Scene, nextScope = workbenchScope) => {
    setWorkbenchScope(nextScope);
    setCardMenuOpen(false);
    setGameLibraryOpen(false);
    if (next !== 'insert') {
      setCoursewareEditorOpen(false);
      if (next === 'teach') {
        setInsertStep('teaching');
      } else if (next === 'report') {
        setInsertStep('reportOpen');
      } else {
        setInsertStep('list');
      }
    }
    setScene(next);
    const nextUrl = new URL(window.location.href);
    nextUrl.searchParams.set('scene', next);
    nextUrl.searchParams.set('scope', nextScope);
    nextUrl.searchParams.delete('step');
    window.history.replaceState(null, '', nextUrl);
  };

  const updateInsertStep = (step: InsertStep, options: { persist?: boolean } = {}) => {
    setInsertStep(step);
    if (step !== 'list') {
      setCoursewareEditorOpen(true);
    }
    if (step !== 'library') {
      setGameLibraryOpen(false);
    }
    if (options.persist) {
      const nextUrl = new URL(window.location.href);
      nextUrl.searchParams.set('scene', 'insert');
      nextUrl.searchParams.set('step', step);
      window.history.replaceState(null, '', nextUrl);
    }
  };

  const openProduction = (scope = workbenchScope) => {
    window.location.href = getProductionPlatformUrl(scope);
  };

  const openCloneProduction = () => {
    window.open(`${PLATFORM_URL}/?cloneCoursewareId=1`, '_blank', 'noopener,noreferrer');
  };

  const openEditProduction = (scope = workbenchScope) => {
    window.open(getEditProductionUrl(scope), '_blank', 'noopener,noreferrer');
  };

  return (
    <div className="app">
      <main className="stage">
        {scene === 'resources' && (
          <ScreenshotStage
            src={scopeAssets[workbenchScope].entry}
            alt={`小学工作台${scopeAssets[workbenchScope].label}新增 AI 互动课件入口`}
          >
            <button
              className="hotspot entry"
              aria-label={`${scopeAssets[workbenchScope].label}新建AI互动资源`}
              onClick={() => {
                setActiveScope(workbenchScope === 'school' ? '校本资源' : '集团资源');
                openProduction(workbenchScope);
              }}
            />
            <ScopeSwitchHotspots
              currentScope={workbenchScope}
              onSwitch={scope => jumpScene('resources', scope)}
            />
            <button
              className="cardRevealHotspot"
              aria-label="打开资源卡片更多菜单"
              onClick={() => setCardMenuOpen(open => !open)}
            />
            {cardMenuOpen && (
              <InlineCardMenu
                onCollect={() => {
                  setCardMenuOpen(false);
                  setCollectOpen(true);
                }}
                onClone={() => {
                  setCardMenuOpen(false);
                  openCloneProduction();
                }}
                onEdit={() => {
                  setCardMenuOpen(false);
                  openEditProduction(workbenchScope);
                }}
                onEditTag={() => {
                  setCardMenuOpen(false);
                  setTagDrawerOpen(true);
                }}
              />
            )}
            {workbenchScope === 'school' && (
              <button
                className="schoolTagEntryHotspot"
                aria-label="管理校本标签"
                onClick={() => window.open(shellPath('/?scene=tagAdmin&scope=school'), '_blank', 'noopener,noreferrer')}
              >
                管理校本标签
              </button>
            )}
          </ScreenshotStage>
        )}

        {scene === 'collected' && (
          <ScreenshotStage
            src={scopeAssets[workbenchScope].menu}
            alt={`小学工作台${scopeAssets[workbenchScope].label}资源卡片更多菜单`}
          >
            <ScopeSwitchHotspots
              currentScope={workbenchScope}
              onSwitch={scope => jumpScene('collected', scope)}
            />
            <button
              className="menuHotspot collect"
              aria-label="收录到"
              onClick={() => setCollectOpen(true)}
            />
            <button
              className="menuHotspot editTag"
              aria-label="编辑标签"
              onClick={() => setTagDrawerOpen(true)}
            />
            <button
              className="menuHotspot play"
              aria-label="播放"
              onClick={() => jumpScene('teach')}
            />
          </ScreenshotStage>
        )}

        {scene === 'tagAdmin' && (
          <TagAdminScene
            onBack={() => jumpScene('collected', 'school')}
            onGroupResources={() => jumpScene('resources', 'group')}
          />
        )}

        {scene === 'insert' && (
          <CoursewareInsertDemo
            editorOpen={coursewareEditorOpen}
            gameLibraryOpen={gameLibraryOpen}
            step={insertStep}
            onOpenEditor={() => {
              setCoursewareEditorOpen(true);
              setGameLibraryOpen(false);
              updateInsertStep('editor');
            }}
            onOpenGameLibrary={() => {
              setGameLibraryOpen(true);
              updateInsertStep('library');
            }}
            onInsertGame={() => updateInsertStep('inserted')}
            onStartTeaching={() => updateInsertStep('teaching')}
            onOpenStudentScreen={() => updateInsertStep('student')}
            onOpenReportEntry={() => updateInsertStep('reportEntry')}
            onOpenReport={() => updateInsertStep('reportOpen')}
          />
        )}

        {scene === 'teach' && (
          <CoursewareInsertDemo
            editorOpen
            gameLibraryOpen={false}
            step={insertStep === 'list' ? 'teaching' : insertStep}
            onOpenEditor={() => undefined}
            onOpenGameLibrary={() => undefined}
            onInsertGame={() => undefined}
            onStartTeaching={() => undefined}
            onOpenStudentScreen={() => updateInsertStep('student')}
            onOpenReportEntry={() => updateInsertStep('reportEntry')}
            onOpenReport={() => updateInsertStep('reportOpen')}
          />
        )}

        {scene === 'report' && (
          <CoursewareInsertDemo
            editorOpen
            gameLibraryOpen={false}
            step={insertStep === 'list' ? 'reportEntry' : insertStep}
            onOpenEditor={() => undefined}
            onOpenGameLibrary={() => undefined}
            onInsertGame={() => undefined}
            onStartTeaching={() => undefined}
            onOpenStudentScreen={() => undefined}
            onOpenReportEntry={() => undefined}
            onOpenReport={() => updateInsertStep('reportOpen')}
          />
        )}
      </main>

      {collectOpen && (
        <CollectModal
          sourceScope={workbenchScope}
          onClose={() => setCollectOpen(false)}
          onConfirm={() => {
            setCollected(true);
            setCollectOpen(false);
            showToast('收录成功~');
          }}
        />
      )}

      {tagDrawerOpen && (
        <EditTagModal
          sourceScope={workbenchScope}
          onClose={() => setTagDrawerOpen(false)}
          onConfirm={() => {
            setTagDrawerOpen(false);
            showToast('标签编辑成功。');
          }}
        />
      )}
      {toastText && <div className="toast">{toastText}</div>}
    </div>
  );
}

function InlineCardMenu({
  onCollect,
  onClone,
  onEdit,
  onEditTag,
}: {
  onCollect: () => void;
  onClone: () => void;
  onEdit: () => void;
  onEditTag: () => void;
}) {
  return (
    <div className="inlineCardMenu">
      <button onClick={onCollect}>收录到</button>
      <button onClick={onClone}>一键同款</button>
      <span>复制ID</span>
      <button onClick={onEdit}>编辑</button>
      <button onClick={onEditTag}>编辑标签</button>
      <span>播放</span>
      <span>删除</span>
    </div>
  );
}

function ScopeSwitchHotspots({
  currentScope,
  onSwitch,
}: {
  currentScope: WorkbenchScope;
  onSwitch: (scope: WorkbenchScope) => void;
}) {
  return (
    <>
      {currentScope !== 'group' && (
        <button
          className="scopeSwitchHotspot group"
          aria-label="切换到集团资源"
          onClick={() => onSwitch('group')}
        />
      )}
      {currentScope !== 'school' && (
        <button
          className="scopeSwitchHotspot school"
          aria-label="切换到校本资源"
          onClick={() => onSwitch('school')}
        />
      )}
    </>
  );
}

function ScreenshotStage({
  src,
  alt,
  children,
  className = '',
}: {
  src: string;
  alt: string;
  children?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`screenshotStage ${className}`}>
      <img src={src} alt={alt} className="screenshot" />
      {children}
    </div>
  );
}

function WorkbenchScene({
  activeScope,
  collected,
  onCollect,
  onPlay,
  onTagEdit,
}: {
  activeScope: ResourceScope;
  collected: boolean;
  onCollect: () => void;
  onPlay: () => void;
  onTagEdit: () => void;
}) {
  return (
    <div className="workbench">
      <aside className="side">
        <div className="brand">iTeach小学工作台</div>
        <nav>
          <span>集团测评</span>
          <span>校本测评</span>
          <span>成绩管理</span>
          <strong>资源管理</strong>
          {scopes.map(scope => (
            <button key={scope} className={scope === activeScope ? 'active' : ''}>{scope}</button>
          ))}
          <span>回收站</span>
        </nav>
      </aside>
      <section className="content">
        <header className="contentHeader">
          <div>
            <h1>{activeScope}</h1>
            <p>AI素材工坊 · 游戏资源 · 最新发布</p>
          </div>
          <div className="headerActions">
            <button className="primary" onClick={() => {
              window.location.href = getProductionPlatformUrl(activeScope === '集团资源' ? 'group' : 'school');
            }}>
              <Wand2 size={18} /> 新建AI互动课件
            </button>
            <div className="search"><Search size={18} /> 搜索资源标题、ID</div>
          </div>
        </header>

        <div className="filters">
          <span>资源类型</span>
          <button className="selected">游戏</button>
          <button>视频</button>
          <button>图片</button>
          <button>音频</button>
          <span>学科</span>
          <button className="selected">全部</button>
          <button>语文</button>
          <button>数学</button>
          <button>英语</button>
          <button>创客</button>
          <button>系统工具</button>
        </div>

        <div className="resourceGrid">
          <ResourceCard
            title="数字小神探 - 跑酷"
            badge={collected ? '已收录到广州学校' : 'AI互动课件'}
            featured
            onCollect={onCollect}
            onPlay={onPlay}
            onTagEdit={onTagEdit}
          />
          {['博文妙笔B-三年级第7讲', '时态匹配游戏', '数字连线游戏-蝴蝶', '山水盲盒猜猜乐', '校园一角我来绘'].map((title, index) => (
            <ResourceCard
              key={title}
              title={title}
              badge={index % 2 === 0 ? '集团资源' : '校本资源'}
              onCollect={onCollect}
              onPlay={onPlay}
              onTagEdit={onTagEdit}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function ResourceCard({
  title,
  badge,
  featured,
  onCollect,
  onPlay,
  onTagEdit,
}: {
  title: string;
  badge: string;
  featured?: boolean;
  onCollect: () => void;
  onPlay: () => void;
  onTagEdit: () => void;
}) {
  return (
    <article className={featured ? 'resourceCard featured' : 'resourceCard'}>
      <div className="thumb">
        <span>{featured ? '数学小神探' : 'AI互动游戏'}</span>
        <button onClick={onPlay}><Play size={16} /> 播放</button>
      </div>
      <h3>{title}</h3>
      <p>引用1 | 浏览2</p>
      <span className="badge">{badge}</span>
      <div className="ops">
        <button onClick={onCollect}><FilePlus2 size={15} /> 收录到</button>
        <button><Wand2 size={15} /> 一键同款</button>
        <button><Copy size={15} /> 复制ID</button>
        <button onClick={onTagEdit}><Tags size={15} /> 编辑标签</button>
        <button onClick={onPlay}><Play size={15} /> 播放</button>
        <button><Trash2 size={15} /> 删除</button>
      </div>
    </article>
  );
}

function ContentTagField({
  tone = 'blue',
}: {
  tone?: 'blue' | 'soft';
}) {
  const [contentTags, setContentTags] = useState(['闯关玩法', '语音跟读', '清新插画风']);
  const [tagInput, setTagInput] = useState('');
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editingText, setEditingText] = useState('');

  const addTag = () => {
    const next = tagInput.trim();
    if (!next || contentTags.includes(next)) return;
    setContentTags(prev => [...prev, next]);
    setTagInput('');
  };

  const commitEdit = () => {
    if (editingIndex === null) return;
    const next = editingText.trim();
    setContentTags(prev => prev.map((tag, index) => (index === editingIndex ? (next || tag) : tag)));
    setEditingIndex(null);
    setEditingText('');
  };

  return (
    <div className={`contentTagField ${tone}`}>
      <div className="contentTagList">
        {contentTags.map((tag, index) => (
          <span key={`${tag}-${index}`} className="contentTagPill">
            {editingIndex === index ? (
              <input
                value={editingText}
                onChange={event => setEditingText(event.target.value)}
                onBlur={commitEdit}
                onKeyDown={event => {
                  if (event.key === 'Enter') commitEdit();
                  if (event.key === 'Escape') {
                    setEditingIndex(null);
                    setEditingText('');
                  }
                }}
                autoFocus
              />
            ) : (
              <button
                type="button"
                className="contentTagText"
                onDoubleClick={() => {
                  setEditingIndex(index);
                  setEditingText(tag);
                }}
                title="双击编辑"
              >
                {tag}
              </button>
            )}
            <X
              size={13}
              onClick={() => setContentTags(prev => prev.filter((_, itemIndex) => itemIndex !== index))}
            />
          </span>
        ))}
        <input
          className="contentTagAddInput"
          value={tagInput}
          onChange={event => setTagInput(event.target.value)}
          onBlur={addTag}
          onKeyDown={event => {
            if (event.key === 'Enter') addTag();
          }}
          placeholder="输入自定义标签，回车添加"
        />
      </div>
      <p>非必填，用于标记玩法或视觉风格。</p>
    </div>
  );
}

function CollectModal({
  sourceScope,
  onClose,
  onConfirm,
}: {
  sourceScope: WorkbenchScope;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const targetOptions: { key: CollectTarget; label: string; icon: React.ReactNode }[] = sourceScope === 'group'
    ? [
      { key: 'school', label: '校本资源库', icon: <BookOpen size={18} /> },
      { key: 'personal', label: '个人资源库', icon: <Users size={18} /> },
    ]
    : [
      { key: 'group', label: '集团资源库', icon: <FolderTree size={18} /> },
      { key: 'personal', label: '个人资源库', icon: <Users size={18} /> },
    ];
  const [target, setTarget] = useState<CollectTarget>(targetOptions[0].key);
  const [school, setSchool] = useState('广州学校');
  const [subject, setSubject] = useState('数学');
  const [grade, setGrade] = useState('三年级');
  const [selectedTags, setSelectedTags] = useState(['数学', '加减乘除', 'AI互动课件']);
  const tagOptions = ['基础知识', '数与运算', '图形与几何', '解决问题', '表达与展示'];
  const resourceTagLabel = target === 'school' ? '校本标签' : target === 'group' ? '知识点标签' : null;
  const toggleTag = (tag: string) => {
    setSelectedTags(prev => (
      prev.includes(tag) ? prev.filter(item => item !== tag) : [...prev, tag]
    ));
  };

  return (
    <div className="modalOverlay">
      <div className={target === 'school' ? 'collectModal' : 'collectModal noTargetList'}>
        <button className="close" onClick={onClose}><X size={22} /></button>
        <aside>
          <h2>收录到</h2>
          {targetOptions.map(item => (
            <button
              key={item.key}
              className={target === item.key ? 'tab active' : 'tab'}
              onClick={() => setTarget(item.key)}
            >
              {item.icon} {item.label}
            </button>
          ))}
        </aside>
        {target === 'school' && (
          <section className="schoolList">
            {schools.map(item => (
            <button key={item} className={school === item ? 'active' : ''} onClick={() => setSchool(item)}>
              <span className="folder" />
              {item}
              {school === item && <Check size={22} />}
            </button>
            ))}
          </section>
        )}
        <section className="collectForm">
          <label><b>*</b> 游戏名称</label>
          <div className="fieldInput">数字小神探 - 跑酷 <span>10 / 30</span></div>
          <label><b>*</b> 科目</label>
          <div className="chips">{['语文', '创客', '美术', '思辨与口才', '英语', '顾问通识', '系统工具', '数学'].map(item => (
            <button key={item} className={item === subject ? 'selected' : ''} onClick={() => setSubject(item)}>{item}</button>
          ))}</div>
          <label><b>*</b> 年级</label>
          <div className="chips">{['S1', 'S2', 'S3', '一年级', '二年级', '三年级'].map(item => (
            <button key={item} className={item === grade ? 'selected' : ''} onClick={() => setGrade(item)}>{item}</button>
          ))}</div>
          {resourceTagLabel && (
            <>
              <label><b>*</b> {resourceTagLabel}</label>
              <div className="selectTree">
                {selectedTags.map(item => (
                  <span key={item}>{item}<X size={13} onClick={() => setSelectedTags(selectedTags.filter(tag => tag !== item))} /></span>
                ))}
                <ChevronDown size={16} />
              </div>
              <div className="treeMenu">
                {tagOptions.map(item => (
                  <label key={item}>
                    <input type="checkbox" checked={selectedTags.includes(item)} onChange={() => toggleTag(item)} /> {item}
                  </label>
                ))}
              </div>
            </>
          )}
          <label className="contentTagLabel">
            内容标签 <span>AI默认推荐</span>
          </label>
          <ContentTagField />
        </section>
        <footer>
          <button onClick={onClose}>取消</button>
          <button className="primary" onClick={onConfirm}>确定</button>
        </footer>
      </div>
    </div>
  );
}

function EditTagModal({
  sourceScope,
  onClose,
  onConfirm,
}: {
  sourceScope: WorkbenchScope;
  onClose: () => void;
  onConfirm: () => void;
}) {
  const [subject, setSubject] = useState('数学');
  const [grade, setGrade] = useState('三年级');
  const [selectedTags, setSelectedTags] = useState(['数学', '加减乘除', 'AI互动课件']);
  const tagOptions = ['数与运算', '加减乘除', '表内乘除法', '解决问题', '表达与展示'];
  const openTagAdmin = () => {
    window.open(shellPath('/?scene=tagAdmin'), '_blank', 'noopener,noreferrer');
  };
  const toggleTag = (tag: string) => {
    setSelectedTags(prev => (
      prev.includes(tag) ? prev.filter(item => item !== tag) : [...prev, tag]
    ));
  };

  return (
    <div className="modalOverlay">
      <div className="editTagModal">
        <header>
          <h2>编辑标签</h2>
          <button onClick={onClose}><X size={20} /></button>
        </header>
        <section className="editTagBody">
          <label>游戏名称</label>
          <div className="blueInput">数字小神探 - 跑酷 <span>10 / 30</span></div>

          <label>科目</label>
          <div className="blueChips">
            {['语文', '创客', '美术', '思辨与口才', '英语', '顾问通识', '系统工具', '数学'].map(item => (
              <button key={item} className={item === subject ? 'selected' : ''} onClick={() => setSubject(item)}>{item}</button>
            ))}
          </div>

          <label>年级</label>
          <div className="blueChips">
            {['S1', 'S2', 'S3', '一年级', '二年级', '三年级'].map(item => (
              <button key={item} className={item === grade ? 'selected' : ''} onClick={() => setGrade(item)}>{item}</button>
            ))}
          </div>

          <div className="editLabelRow">
            <label>{sourceScope === 'school' ? '校本标签' : '知识点标签'}</label>
            {sourceScope === 'school' && (
              <button onClick={openTagAdmin}>管理校本标签</button>
            )}
          </div>
          <div className="blueTagSelector">
            {selectedTags.map(tag => (
              <span key={tag}>{tag}<X size={13} onClick={() => setSelectedTags(selectedTags.filter(item => item !== tag))} /></span>
            ))}
            <ChevronDown size={16} />
          </div>
          <div className="blueTreeMenu">
            {tagOptions.map(item => (
              <label key={item}>
                <input type="checkbox" checked={selectedTags.includes(item)} onChange={() => toggleTag(item)} /> {item}
              </label>
            ))}
          </div>
          <label className="contentTagLabel">
            内容标签 <span>AI默认推荐</span>
          </label>
          <ContentTagField tone="soft" />
        </section>
        <footer>
          <button onClick={onClose}>取消</button>
          <button className="primary" onClick={onConfirm}>确定</button>
        </footer>
      </div>
    </div>
  );
}

function TagAdminScene({
  onBack,
  onGroupResources,
}: {
  onBack: () => void;
  onGroupResources: () => void;
}) {
  const [school, setSchool] = useState('广州学校');
  const [subject, setSubject] = useState('数学');
  const [tree, setTree] = useState<TagNode[]>(() => cloneTags(initialSchoolTags));
  const [query, setQuery] = useState('');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [toastText, setToastText] = useState('');

  const showToast = (text: string) => {
    setToastText(text);
    window.setTimeout(() => setToastText(''), 1600);
  };

  const resetBySchoolSubject = (nextSchool = school, nextSubject = subject) => {
    setSchool(nextSchool);
    setSubject(nextSubject);
    setTree(cloneTags(initialSchoolTags));
    setQuery('');
    showToast('已按学校和科目初始化校本标签树');
  };

  const addRoot = () => {
    setTree(prev => [...prev, { id: makeTagId(null, prev), name: `一级标签${prev.length + 1}` }]);
  };

  const addChildNode = (node: TagNode) => {
    const childCount = node.children?.length || 0;
    const child = { id: makeTagId(node.id, node.children || []), name: `子级标签${childCount + 1}` };
    setTree(prev => appendChild(prev, node.id, child));
  };

  const addSiblingNode = (node: TagNode) => {
    setTree(prev => updateTree(prev, node.id, (_node, siblings, index) => {
      const sibling = { id: makeTagId(node.id.split('-').slice(0, -1).join('-') || null, siblings), name: `同级标签${siblings.length + 1}` };
      const next = [...siblings];
      next.splice(index + 1, 0, sibling);
      return next;
    }));
  };

  const renameNode = (nodeId: string, name: string) => {
    setTree(prev => updateTree(prev, nodeId, (node, siblings, index) => {
      const next = [...siblings];
      next[index] = { ...node, name: name.trim() || node.name };
      return next;
    }));
  };

  const moveNode = (nodeId: string, direction: -1 | 1) => {
    setTree(prev => updateTree(prev, nodeId, (_node, siblings, index) => {
      const targetIndex = index + direction;
      if (targetIndex < 0 || targetIndex >= siblings.length) return siblings;
      const next = [...siblings];
      [next[index], next[targetIndex]] = [next[targetIndex], next[index]];
      return next;
    }));
  };

  const deleteNode = (node: TagNode) => {
    const message = node.children?.length
      ? '要删除的数据中存在已被使用的标签，确定要继续执行当前删除操作吗？'
      : '当前标签已被使用，确定要删除当前标签吗？';
    if (hasUsedTag(node) && !window.confirm(message)) return;
    setTree(prev => removeNode(prev, node.id).next);
  };

  const copyId = async (id: string) => {
    await navigator.clipboard?.writeText(id).catch(() => undefined);
    showToast('ID复制成功');
  };

  const handleDropOnNode = (targetId: string) => {
    if (!draggingId || draggingId === targetId) return;
    setTree(prev => {
      const removedResult = removeNode(prev, draggingId);
      if (!removedResult.removed) return prev;
      return appendChild(removedResult.next, targetId, removedResult.removed);
    });
    setDraggingId(null);
  };

  const matchedPath = query.trim()
    ? findTagPath(
      tree,
      node => query.trim().startsWith('SCH-')
        ? node.id === query.trim()
        : node.name.includes(query.trim()),
    )
    : null;
  const matchedNode = matchedPath?.[matchedPath.length - 1];

  return (
    <ScreenshotStage
      src={`${import.meta.env.BASE_URL}assets/school-tag-header.png`}
      alt="小学工作台校本标签管理"
    >
      {toastText && <div className="toast">{toastText}</div>}
      <button className="tagAdminBackHotspot" onClick={onBack} aria-label="返回" />
      <button className="tagAdminGroupHotspot" onClick={onGroupResources} aria-label="返回集团资源" />
      <div className="tagAdminWorkspace">
        <section className="tagAdminToolbar blue">
          <label>
            学校
            <select value={school} onChange={event => resetBySchoolSubject(event.target.value, subject)}>
              {schools.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <label>
            科目
            <select value={subject} onChange={event => resetBySchoolSubject(school, event.target.value)}>
              {subjects.map(item => <option key={item}>{item}</option>)}
            </select>
          </label>
          <div className="adminSearch">
            <Search size={18} />
            <input
              value={query}
              onChange={event => setQuery(event.target.value)}
              placeholder="搜索标签名称或精确输入标签ID"
            />
          </div>
          <button className="primary" onClick={addRoot}><Plus size={18} /> 添加一级标签</button>
        </section>

        {matchedPath && matchedNode && (
          <section className="searchResult compact">
            <div>
              <span>所在枝干</span>
              <strong>{matchedPath.map(node => node.name).join(' / ')}</strong>
            </div>
            <div>
              <span>标签ID</span>
              <strong>{matchedNode.id}</strong>
            </div>
            <div>
              <span>直接下级目录</span>
              <strong>{matchedNode.children?.map(node => node.name).join('、') || '暂无下级'}</strong>
            </div>
          </section>
        )}

        <section className="tagTreePanel bluePanel">
          <div className="tagTreeHeader">
            <div>
              <h2>{subject} 校本标签树</h2>
              <span>当前学校：{school} · 初始化来源：集团知识点树</span>
            </div>
            <button className="primary" onClick={() => showToast('保存成功，校本标签树已生效')}>保存</button>
          </div>
          <div className="tagTreeColumns">
            <span>标签名称</span>
            <span>标签ID</span>
            <span>状态</span>
            <span>操作</span>
          </div>
          <div className="tagTreeList">
            {tree.map((node, index) => (
              <TagTreeRow
                key={node.id}
                node={node}
                depth={0}
                index={index}
                siblingCount={tree.length}
                renamingId={renamingId}
                setRenamingId={setRenamingId}
                renameNode={renameNode}
                addChild={addChildNode}
                addSibling={addSiblingNode}
                moveNode={moveNode}
                deleteNode={deleteNode}
                copyId={copyId}
                draggingId={draggingId}
                setDraggingId={setDraggingId}
                onDropNode={handleDropOnNode}
              />
            ))}
          </div>
        </section>
      </div>
    </ScreenshotStage>
  );
}

function TagTreeRow({
  node,
  depth,
  index,
  siblingCount,
  renamingId,
  setRenamingId,
  renameNode,
  addChild,
  addSibling,
  moveNode,
  deleteNode,
  copyId,
  draggingId,
  setDraggingId,
  onDropNode,
}: {
  node: TagNode;
  depth: number;
  index: number;
  siblingCount: number;
  renamingId: string | null;
  setRenamingId: (id: string | null) => void;
  renameNode: (id: string, name: string) => void;
  addChild: (node: TagNode) => void;
  addSibling: (node: TagNode) => void;
  moveNode: (id: string, direction: -1 | 1) => void;
  deleteNode: (node: TagNode) => void;
  copyId: (id: string) => void;
  draggingId: string | null;
  setDraggingId: (id: string | null) => void;
  onDropNode: (id: string) => void;
}) {
  const [draft, setDraft] = useState(node.name);
  const children = node.children || [];

  return (
    <div className={draggingId === node.id ? 'tagNode dragging' : 'tagNode'}>
      <div
        className="tagNodeRow"
        style={{ paddingLeft: 14 + depth * 22 }}
        draggable
        onDragStart={() => setDraggingId(node.id)}
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.stopPropagation();
          onDropNode(node.id);
        }}
      >
        <span className="dragHandle">⋮⋮</span>
        <span className="treeLine" />
        {renamingId === node.id ? (
          <input
            className="renameInput"
            value={draft}
            autoFocus
            onChange={event => setDraft(event.target.value)}
            onBlur={() => {
              renameNode(node.id, draft);
              setRenamingId(null);
            }}
            onKeyDown={event => {
              if (event.key === 'Enter') {
                renameNode(node.id, draft);
                setRenamingId(null);
              }
            }}
          />
        ) : (
          <span className="tagName" onDoubleClick={() => setRenamingId(node.id)}>{node.name}</span>
        )}
        <code>{node.id}</code>
        {node.used ? <em className="usedBadge">已挂载{node.resourceCount || 1}个资源</em> : <span className="statusPlaceholder" />}
        <div className="tagActions">
          <button onClick={() => addChild(node)}>添加子级</button>
          <button onClick={() => addSibling(node)}>添加同级</button>
          <button onClick={() => setRenamingId(node.id)}>重命名</button>
          <button disabled={index === 0} onClick={() => moveNode(node.id, -1)}>向上</button>
          <button disabled={index === siblingCount - 1} onClick={() => moveNode(node.id, 1)}>向下</button>
          <button onClick={() => copyId(node.id)}>复制ID</button>
          <button className="danger" onClick={() => deleteNode(node)}>删除</button>
        </div>
      </div>
      {children.map((child, childIndex) => (
        <TagTreeRow
          key={child.id}
          node={child}
          depth={depth + 1}
          index={childIndex}
          siblingCount={children.length}
          renamingId={renamingId}
          setRenamingId={setRenamingId}
          renameNode={renameNode}
          addChild={addChild}
          addSibling={addSibling}
          moveNode={moveNode}
          deleteNode={deleteNode}
          copyId={copyId}
          draggingId={draggingId}
          setDraggingId={setDraggingId}
          onDropNode={onDropNode}
        />
      ))}
    </div>
  );
}

function CoursewareInsertDemo({
  editorOpen,
  gameLibraryOpen,
  step,
  onOpenEditor,
  onOpenGameLibrary,
  onInsertGame,
  onStartTeaching,
  onOpenStudentScreen,
  onOpenReportEntry,
  onOpenReport,
}: {
  editorOpen: boolean;
  gameLibraryOpen: boolean;
  step: InsertStep;
  onOpenEditor: () => void;
  onOpenGameLibrary: () => void;
  onInsertGame: () => void;
  onStartTeaching: () => void;
  onOpenStudentScreen: () => void;
  onOpenReportEntry: () => void;
  onOpenReport: () => void;
}) {
  if (step === 'reportOpen') {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/learning-report-entry.png`}
        alt="学情报告入口"
      >
        <LearningReportPhoneOverlay onClose={onOpenReportEntry} />
      </ScreenshotStage>
    );
  }

  if (step === 'reportEntry') {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/learning-report-entry.png`}
        alt="学情报告入口"
      >
        <button
          className="reportPhoneHotspot"
          aria-label="打开学情报告"
          onClick={onOpenReport}
        />
      </ScreenshotStage>
    );
  }

  if (step === 'student') {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/student-small-screen-game.png`}
        alt="学习机小屏学生收到互动游戏并开始完成"
        className="studentScreenStage"
      >
        <button
          className="studentFinishHotspot"
          aria-label="学生完成作答"
          onClick={onOpenReportEntry}
        />
      </ScreenshotStage>
    );
  }

  if (step === 'teaching') {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/teaching-distribute-game.png`}
        alt="面授授课端下发互动游戏"
        className="teachingScreenStage"
      >
        <button
          className="teachingStarHotspot"
          aria-label="进入小屏互动游戏"
          onClick={onOpenStudentScreen}
        />
      </ScreenshotStage>
    );
  }

  if (step === 'inserted') {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/courseware-inserted.png`}
        alt="插入课件后"
      >
        <button
          className="startTeachingHotspot"
          aria-label="进入面授授课"
          onClick={onStartTeaching}
        />
      </ScreenshotStage>
    );
  }

  if (!editorOpen) {
    return (
      <ScreenshotStage
        src={`${import.meta.env.BASE_URL}assets/courseware-list-open.png`}
        alt="课件列表页打开一个课件"
      >
        <button
          className="coursewareEditHotspot"
          aria-label="编辑课件"
          onClick={onOpenEditor}
        />
      </ScreenshotStage>
    );
  }

  return (
    <ScreenshotStage
      src={gameLibraryOpen
        ? `${import.meta.env.BASE_URL}assets/courseware-editor-game-library-modal.png`
        : `${import.meta.env.BASE_URL}assets/courseware-editor-game-library-entry.png`}
      alt={gameLibraryOpen ? '点击游戏库后出现弹窗' : '课件编辑器入口'}
    >
      {!gameLibraryOpen && (
        <button
          className="gameLibraryHotspot"
          aria-label="游戏库"
          onClick={onOpenGameLibrary}
        />
      )}
      {gameLibraryOpen && (
        <button
          className="insertFirstGameHotspot"
          aria-label="插入第一个互动课件"
          onClick={onInsertGame}
        />
      )}
    </ScreenshotStage>
  );
}

function LearningReportPhoneOverlay({ onClose }: { onClose: () => void }) {
  const mastery = [
    { label: '颜色识别', value: '96%', width: 96 },
    { label: '语音表达', value: '91%', width: 91 },
    { label: '反应速度', value: '84%', width: 84 },
  ];

  return (
    <div className="phoneReportOverlay">
      <div className="phoneReportPanel">
        <button className="phoneReportClose" onClick={onClose} aria-label="关闭学情报告">×</button>
        <div className="phoneReportScroll">
          <header className="phoneReportHero">
            <span>AI 学情报告</span>
            <h2>认识颜色</h2>
            <p>基于本次互动游戏作答、语音评测和闯关表现生成</p>
          </header>

          <section className="phoneReportStats">
            <article><strong>2</strong><span>练习次数</span></article>
            <article><strong>02:18</strong><span>平均用时</span></article>
            <article><strong>110</strong><span>最高得分</span></article>
            <article><strong>91.7%</strong><span>正确率</span></article>
          </section>

          <section className="phoneReportCard">
            <div className="phoneReportTitle">
              <strong>学习概览</strong>
              <em>3 个关卡 · 12 道题</em>
            </div>
            <p>能稳定识别红、黄、蓝三类颜色，语音作答完整度较好；在连续辨认和快速反应题中偶有犹豫。</p>
          </section>

          <section className="phoneReportCard">
            <div className="phoneReportTitle">
              <strong>知识点掌握雷达图</strong>
              <em>综合表现优秀</em>
            </div>
            <div className="reportRadarMini">
              <svg viewBox="0 0 260 190" role="img" aria-label="知识点掌握雷达图">
                <polygon className="radarGrid radarGrid3" points="130,26 226,158 34,158" />
                <polygon className="radarGrid radarGrid2" points="130,62 190,144 70,144" />
                <polygon className="radarGrid radarGrid1" points="130,98 154,132 106,132" />
                <line className="radarAxis" x1="130" y1="26" x2="130" y2="158" />
                <line className="radarAxis" x1="130" y1="26" x2="34" y2="158" />
                <line className="radarAxis" x1="130" y1="26" x2="226" y2="158" />
                <polygon className="radarValue" points="130,34 214,154 48,153" />
                <circle className="radarDot blue" cx="130" cy="34" r="5" />
                <circle className="radarDot orange" cx="48" cy="153" r="5" />
                <circle className="radarDot green" cx="214" cy="154" r="5" />
              </svg>
              <span className="radarScore top">基础色的认识 96%</span>
              <span className="radarScore left">进阶色的认识 88%</span>
              <span className="radarScore right">特殊色的认识 82%</span>
            </div>
            <div className="masteryBars">
              {mastery.map(item => (
                <div key={item.label} className="masteryBar">
                  <div><span>{item.label}</span><em>{item.value}</em></div>
                  <b style={{ width: `${item.width}%` }} />
                </div>
              ))}
            </div>
          </section>

          <section className="phoneReportCard">
            <div className="phoneReportTitle">
              <strong>题目表现</strong>
              <em>需巩固 2 项</em>
            </div>
            <div className="questionReview ok"><span>红色物品辨认</span><strong>4/4</strong></div>
            <div className="questionReview ok"><span>黄色物品辨认</span><strong>3/3</strong></div>
            <div className="questionReview warn"><span>蓝色物品快速选择</span><strong>2/3</strong></div>
            <div className="questionReview warn"><span>完整句式表达</span><strong>2/2</strong></div>
          </section>

          <section className="phoneReportCard">
            <div className="phoneReportTitle">
              <strong>个性化建议</strong>
              <em>课后 5 分钟</em>
            </div>
            <ul className="phoneAdviceList">
              <li>继续用生活物品做颜色分类，重点增加蓝色物品辨认。</li>
              <li>鼓励使用“这是蓝色的……”完整句式回答。</li>
              <li>下次可挑战颜色和形状组合题，提升迁移能力。</li>
            </ul>
          </section>

          <button className="phoneReportAction">再玩一次</button>
        </div>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(<App />);
