
import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Project, ProjectCategory } from '../types';
import { formatImageUrl } from '../utils/imageHelper';
import ProjectDetailModal from '../components/ProjectDetailModal';
import LaurelIcon from '../components/LaurelIcon';

interface ProjectListProps {
  category: ProjectCategory;
  projects: Project[];
  pageTitle?: string;
}

const ProjectList: React.FC<ProjectListProps> = ({ category, projects, pageTitle }) => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const filteredProjects = projects.filter(p => p.category === category && p.isPublic !== false);

  const displayProjects = filteredProjects; 
  const isCommercial = category === ProjectCategory.COMMERCIAL;

  useEffect(() => {
    const projectId = searchParams.get('project');
    if (projectId) {
      const found = projects.find(p => p.id === projectId && p.isPublic !== false);
      if (found) {
        setSelectedProject(found);
      }
    } else {
      setSelectedProject(null);
    }
  }, [searchParams, projects]);

  const handleProjectClick = (project: Project) => {
    setSearchParams({ project: project.id });
  };

  const handleCloseModal = () => {
    if (searchParams.has('project')) {
      window.history.back();
    } else {
      setSelectedProject(null);
    }
  };

  return (
    <div className="pt-24 md:pt-40 min-h-screen bg-black text-neutral-300 overflow-x-hidden">
      <div className="max-w-7xl mx-auto px-6 pb-20">
        {/* 헤더 섹션: 왼쪽 정렬 및 하단 선 */}
        <header className="mb-16 md:mb-24">
          <h1 className="text-3xl md:text-5xl font-serif text-white tracking-[0.15em] uppercase mb-4 leading-tight">
            {pageTitle || category}
          </h1>
          <div className="w-12 h-[1px] bg-white/40"></div>
        </header>

        {/* 그리드 레이아웃: 3열 구성 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-16 md:gap-y-24">
          {displayProjects.map((project) => (
            <div 
              key={project.id} 
              className="group cursor-pointer flex flex-col space-y-6"
              onClick={() => handleProjectClick(project)}
            >
              {/* 포스터 영역 */}
              <div className="aspect-[2/3] overflow-hidden bg-neutral-900 border border-white/5 relative shadow-lg">
                {project.posterUrl ? (
                  <img 
                    src={formatImageUrl(project.posterUrl)} 
                    alt={project.title}
                    onError={(e) => {
                      if (project.title === '유서 파이널 최종') {
                        e.currentTarget.src = '/images/the_last_letter_poster.jpg';
                      }
                    }}
                    className={`w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 ${project.title === '노이즈캔슬링' ? 'object-[33.3%_center]' : project.title === '문' ? 'object-[33.3%_center]' : ''}`}
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center text-[10px] tracking-widest text-neutral-700 font-serif italic">
                    NO POSTER
                  </div>
                )}
                
                {project.isAI && (
                  <div className="absolute top-4 right-4 z-10">
                    <div className="bg-black/60 backdrop-blur-md border border-yellow-500/50 px-2 py-1 text-[8px] font-black tracking-[0.2em] text-yellow-500 uppercase rounded-sm">
                      AI FILM
                    </div>
                  </div>
                )}

                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-all duration-500"></div>

                {/* Hover Overlay: Synopsis & Basic Info */}
                <div className="absolute inset-0 bg-black/85 flex flex-col items-center justify-center p-6 md:p-8 opacity-0 group-hover:opacity-100 transition-opacity duration-500 backdrop-blur-sm pointer-events-none">
                  <div className="space-y-5 text-center opacity-0 group-hover:opacity-100 transition-opacity duration-700 delay-100 font-sans">
                    <div className="space-y-2">
                      <p className="text-[9px] text-yellow-500 uppercase tracking-[0.3em] font-black">Information</p>
                      <div className="flex flex-col gap-1">
                        <p className="text-white text-[11px] md:text-xs font-bold tracking-tight uppercase">
                          {project.genre || (isCommercial ? 'Commercial' : 'Drama')}
                        </p>
                        <p className="text-neutral-400 text-[10px] md:text-[11px] tracking-widest font-medium uppercase">
                          {project.runtime || (isCommercial ? project.year : 'N/A')}
                        </p>
                      </div>
                    </div>
                    
                    <div className="w-6 h-[1px] bg-white/20 mx-auto"></div>
                    
                    {(project.synopsis || project.description) && (
                      <p className="text-neutral-200 text-[11px] md:text-[12px] leading-relaxed line-clamp-8 font-normal break-keep">
                        {project.synopsis || project.description}
                      </p>
                    )}

                    {isCommercial && (
                      <div className="pt-2">
                         <span className="text-[10px] text-yellow-600 uppercase tracking-widest font-bold border border-yellow-600/30 px-3 py-1">View Details</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* 정보 영역: 제목 아래 역할 및 수상 정보 추가 */}
              <div className="space-y-3">
                <div className="space-y-1">
                  <div className="flex justify-between items-baseline gap-4">
                    <h3 className="text-lg md:text-xl font-serif text-white tracking-tight leading-tight flex-1">
                      {project.title}
                    </h3>
                    <span className="text-yellow-500 font-bold text-xs tracking-wider shrink-0">
                      {project.year}
                    </span>
                  </div>
                  {project.titleEn && (
                    <p className="text-[10px] md:text-[11px] text-neutral-500 uppercase tracking-[0.2em] font-medium leading-none">
                      {project.titleEn}
                    </p>
                  )}
                </div>

                {/* 참여 역할 및 대표 수상 정보 */}
                <div className="space-y-2">
                  <p className="text-[9px] md:text-[10px] text-neutral-400 uppercase tracking-[0.1em] font-light">
                    {project.role}
                  </p>
                  
                  {project.awardsList && project.awardsList.length > 0 && (
                    <div className="space-y-1.5 pt-2 border-t border-white/5">
                      {project.awardsList.slice(0, 3).map((award, idx) => {
                        const text = typeof award === 'string' ? award : award.text;
                        const link = typeof award === 'object' ? award.link : undefined;
                        const suffixText = typeof award === 'object' ? award.suffixText : undefined;
                        const suffixLink = typeof award === 'object' ? award.suffixLink : undefined;
                        const isAward = typeof award === 'object' && Boolean(award.isAward);
                        const isFestival = typeof award === 'object' && (Boolean(award.isFestival) || isAward);
                        const laurelColor = isAward ? 'text-yellow-600' : 'text-neutral-500';
                        const textColor = isAward ? 'text-yellow-600 font-medium' : 'text-neutral-500';
                        const linkHoverColor = isAward ? 'hover:text-yellow-500' : 'hover:text-yellow-400';

                        return (
                          <div key={idx} className={`flex items-center ${isFestival ? 'gap-0.5' : 'gap-2'} min-w-0`}>
                            {isFestival ? (
                              <LaurelIcon side="left" className={`w-[7px] h-3.5 ${laurelColor} flex-shrink-0`} />
                            ) : (
                              <i className="fas fa-award text-[8px] text-yellow-600 flex-shrink-0"></i>
                            )}
                            {suffixText ? (
                              <p className={`text-[9px] md:text-[10px] ${textColor} leading-tight italic truncate`}>
                                {link ? (
                                  <a
                                    href={link}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className={`${linkHoverColor} hover:underline cursor-pointer transition-colors`}
                                  >
                                    {text}
                                  </a>
                                ) : (
                                  text
                                )}
                                {' '}
                                {suffixLink ? (
                                  <a
                                    href={suffixLink}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    onClick={(e) => e.stopPropagation()}
                                    className={`${linkHoverColor} hover:underline cursor-pointer transition-colors`}
                                  >
                                    {suffixText}
                                  </a>
                                ) : (
                                  suffixText
                                )}
                              </p>
                            ) : link ? (
                              <a
                                href={link}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(e) => e.stopPropagation()}
                                className={`text-[9px] md:text-[10px] ${textColor} ${linkHoverColor} hover:underline leading-tight italic truncate cursor-pointer transition-colors`}
                              >
                                {text}
                              </a>
                            ) : (
                              <p className={`text-[9px] md:text-[10px] ${textColor} leading-tight italic truncate`}>
                                {text}
                              </p>
                            )}
                            {isFestival && (
                              <LaurelIcon side="right" className={`w-[7px] h-3.5 ${laurelColor} flex-shrink-0`} />
                            )}
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 영화 상세 정보 모달 */}
      <ProjectDetailModal 
        project={selectedProject} 
        onClose={handleCloseModal} 
      />
    </div>
  );
};

export default ProjectList;
