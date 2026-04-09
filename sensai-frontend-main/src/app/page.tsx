"use client";

import { useState, useEffect, useMemo, useCallback } from "react";
import { Header } from "@/components/layout/header";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCourses, useSchools, Course as ApiCourse } from "@/lib/api";
import CourseCard from "@/components/CourseCard";
import CreateCourseDialog from "@/components/CreateCourseDialog";
import AssessmentGenerator from "@/components/AssessmentGenerator";

export default function Home() {
  const router = useRouter();
  const { data: session } = useSession();
  const { courses, isLoading, error } = useCourses();
  const { schools } = useSchools();
  const [isCreateCourseDialogOpen, setIsCreateCourseDialogOpen] = useState(false);

  useEffect(() => {
    document.title = 'Home · SensAI';
  }, []);

  const {
    teachingCourses,
    mentoringCourses,
    learningCourses,
    hasTeachingCourses,
    hasMentoringCourses,
    hasLearningCourses,
    hasAnyCourses,
    showSegmentedTabs,
    tabsToShow
  } = useMemo(() => {
    const teachingCourses = courses.filter(course => course.role === 'admin');
    const mentoringCourses = courses.filter(course => course.role === 'mentor');
    const learningCourses = courses.filter(course => course.role !== 'admin' && course.role !== 'mentor');

    const hasTeachingCourses = teachingCourses.length > 0;
    const hasMentoringCourses = mentoringCourses.length > 0;
    const hasLearningCourses = learningCourses.length > 0;

    const roleCount = [hasTeachingCourses, hasMentoringCourses, hasLearningCourses].filter(Boolean).length;
    const showSegmentedTabs = roleCount > 1;

    const tabsToShow = [];
    if (hasTeachingCourses) tabsToShow.push('teaching');
    if (hasMentoringCourses) tabsToShow.push('mentoring');
    if (hasLearningCourses) tabsToShow.push('learning');

    return {
      teachingCourses,
      mentoringCourses,
      learningCourses,
      hasTeachingCourses,
      hasMentoringCourses,
      hasLearningCourses,
      hasAnyCourses: hasTeachingCourses || hasMentoringCourses || hasLearningCourses,
      showSegmentedTabs,
      tabsToShow
    };
  }, [courses]);

  const initialActiveTab = useMemo(() => {
    if (hasLearningCourses && !hasTeachingCourses && !hasMentoringCourses) return 'learning';
    if (hasMentoringCourses && !hasTeachingCourses && !hasLearningCourses) return 'mentoring';
    if (hasTeachingCourses) return 'teaching';
    if (hasMentoringCourses) return 'mentoring';
    return 'learning';
  }, [hasLearningCourses, hasTeachingCourses, hasMentoringCourses]);

  const [activeTab, setActiveTab] = useState<'teaching' | 'mentoring' | 'learning'>(initialActiveTab);
  const [hasSchool, setHasSchool] = useState<boolean | null>(null);
  const [schoolId, setSchoolId] = useState<string | null>(null);

  useEffect(() => {
    if (schools && schools.length > 0) {
      setHasSchool(true);
      setSchoolId(schools[0].id);
    } else {
      setHasSchool(false);
    }
  }, [schools]);

  useEffect(() => {
    if (!tabsToShow.includes(activeTab) && tabsToShow.length > 0) {
      setActiveTab(tabsToShow[0] as any);
    }
  }, [tabsToShow, activeTab]);

  const handleCreateCourseButtonClick = useCallback(() => {
    if (hasSchool && schoolId) {
      setIsCreateCourseDialogOpen(true);
    } else {
      router.push("/school/admin/create");
    }
  }, [hasSchool, schoolId, router]);

  const handleCourseCreationSuccess = useCallback((courseData: { id: string; name: string }) => {
    if (hasSchool && schoolId) {
      router.push(`/school/admin/${schoolId}/courses/${courseData.id}`);
    } else {
      router.push("/school/admin/create");
    }
  }, [hasSchool, schoolId, router]);

  const getCurrentTabCourses = () => {
    switch (activeTab) {
      case 'teaching': return teachingCourses;
      case 'mentoring': return mentoringCourses;
      case 'learning': return learningCourses;
      default: return [];
    }
  };

  const getSingleRoleTitle = () => {
    if (hasMentoringCourses && !hasTeachingCourses && !hasLearningCourses) {
      return "Courses you are mentoring";
    }
    return "Your courses";
  };

  return (
    <>
      <style jsx global>{`
        button:focus { outline: none !important; box-shadow: none !important; border: none !important; }
        html, body { height: 100%; overflow-y: auto; }
      `}</style>

      <div className="min-h-screen overflow-y-auto bg-white dark:bg-black text-black dark:text-white">
        <Header
          showCreateCourseButton={hasAnyCourses || (hasSchool ?? false)}
          showTryDemoButton={!hasLearningCourses}
        />

        <main className="max-w-6xl mx-auto pt-6 px-8 pb-12">

          {isLoading && (
            <div className="flex justify-center items-center py-12">
              <div className="w-12 h-12 border-t-2 border-b-2 rounded-full animate-spin border-foreground"></div>
            </div>
          )}

          {!isLoading && (
            <>
              {showSegmentedTabs && (
                <div className="flex justify-center mb-8">
                  <div className="inline-flex rounded-lg p-1 w-full sm:w-auto bg-[#e5e7eb] dark:bg-[#222222]">
                    {tabsToShow.map((tab) => (
                      <button
                        key={tab}
                        className={`px-4 py-2 rounded-md ${activeTab === tab ? 'bg-white dark:bg-[#333]' : ''}`}
                        onClick={() => setActiveTab(tab as any)}
                      >
                        {tab}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="mb-8">
                {!hasAnyCourses ? (
                  <div className="text-center py-12">
                    <h2 className="text-2xl font-medium mb-2">Create your first course</h2>
                    <button onClick={handleCreateCourseButtonClick} className="px-6 py-3 bg-black text-white rounded-full">
                      Create course
                    </button>
                  </div>
                ) : !showSegmentedTabs && (
                  <h2 className="text-2xl font-medium">{getSingleRoleTitle()}</h2>
                )}
              </div>

              {hasAnyCourses && (
                <>
                  {/* Course grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {getCurrentTabCourses().map((course) => (
                      <CourseCard key={course.id} course={course} />
                    ))}
                  </div>

                  {/* 🔥 ASSESSMENT GENERATOR */}
                  <div className="mt-12 border-t pt-8">
                    <h2 className="text-xl font-semibold mb-4">
                      Assessment Generator (Beta)
                    </h2>

                    <div className="bg-gray-50 dark:bg-[#111111] p-4 rounded-lg">
                      <AssessmentGenerator />
                    </div>
                  </div>
                </>
              )}
            </>
          )}
        </main>
      </div>

      <CreateCourseDialog
        open={isCreateCourseDialogOpen}
        onClose={() => setIsCreateCourseDialogOpen(false)}
        onSuccess={handleCourseCreationSuccess}
        schoolId={schoolId || undefined}
      />
    </>
  );
}