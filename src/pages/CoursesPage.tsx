import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Search, BookOpen } from 'lucide-react';
import { PublicLayout } from '../components/Layout';
import { apiRequest, formatBDT } from '../lib/api';

interface CourseItem {
  _id: string;
  title: string;
  slug: string;
  categoryId: string;
  categoryName: string;
  shortDescription: string;
  thumbnailUrl?: string;
  fee: number;
  duration: string;
  classType: string;
  mentorName: string;
  availableSeats: number;
  status: string;
}

interface CategoryItem {
  _id: string;
  name: string;
  slug: string;
}

export default function CoursesPage() {
  const [courses, setCourses] = useState<CourseItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [search, setSearch] = useState('');
  const [maxFee, setMaxFee] = useState('');
  const [durationFilter, setDurationFilter] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedCategory !== 'all') params.set('category', selectedCategory);
    if (search.trim()) params.set('search', search.trim());
    if (maxFee.trim()) params.set('maxFee', maxFee.trim());
    if (durationFilter.trim()) params.set('duration', durationFilter.trim());

    setLoading(true);
    apiRequest<{ courses: CourseItem[]; categories: CategoryItem[] }>(`/api/public/courses?${params.toString()}`)
      .then((res) => {
        setCourses(res.courses);
        setCategories(res.categories);
      })
      .finally(() => setLoading(false));
  }, [selectedCategory, search, maxFee, durationFilter]);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 dark:text-white">
            Language Courses & Batches
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-400">
            Filter active programs by language track, tuition fee ceiling, or duration.
          </p>
        </div>

        {/* Interactive Filter Controls */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedCategory('all')}
              className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                selectedCategory === 'all'
                  ? 'bg-blue-900 text-white dark:bg-blue-600'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              All Programs
            </button>
            {categories.map((cat) => (
              <button
                key={cat._id}
                type="button"
                onClick={() => setSelectedCategory(cat.slug)}
                className={`px-3.5 py-2 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedCategory === cat.slug
                    ? 'bg-blue-900 text-white dark:bg-blue-600'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search courses..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
              />
            </div>
            <input
              type="number"
              min={0}
              placeholder="Max tuition fee (BDT)"
              value={maxFee}
              onChange={(e) => setMaxFee(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm font-mono tabular-nums"
            />
            <input
              type="text"
              placeholder="Duration (e.g. 4 Months)"
              value={durationFilter}
              onChange={(e) => setDurationFilter(e.target.value)}
              className="w-full px-3 py-2 rounded-lg border border-slate-300 dark:border-slate-700 bg-transparent text-sm"
            />
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3].map((k) => (
              <div key={k} className="h-80 rounded-xl bg-slate-200 dark:bg-slate-800 animate-pulse" />
            ))}
          </div>
        ) : courses.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-12 text-center space-y-2">
            <BookOpen className="w-8 h-8 text-slate-400 mx-auto" />
            <h3 className="font-display font-semibold text-base text-slate-900 dark:text-white">No Courses Match Your Criteria</h3>
            <p className="text-sm text-slate-500">Adjust your filters or check back once new cohorts are published.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {courses.map((course) => (
              <article
                key={course._id}
                className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden flex flex-col"
              >
                <div className="aspect-[4/3] bg-slate-100 dark:bg-slate-800 overflow-hidden">
                  {course.thumbnailUrl ? (
                    <img
                      src={course.thumbnailUrl}
                      alt={course.title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-slate-400">
                      <BookOpen className="w-10 h-10" />
                    </div>
                  )}
                </div>
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2">
                    <div className="text-xs text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2">
                      <span>{course.categoryName}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.duration}</span>
                      <span aria-hidden="true">·</span>
                      <span>{course.classType}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">{course.availableSeats} seats left</span>
                    </div>
                    <h2 className="font-display font-bold text-lg text-slate-900 dark:text-white">{course.title}</h2>
                    <p className="text-sm text-slate-600 dark:text-slate-400 line-clamp-2">{course.shortDescription}</p>
                    <p className="text-xs text-slate-500">Mentor: {course.mentorName}</p>
                  </div>

                  <div className="pt-4 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <span className="font-mono tabular-nums font-bold text-slate-900 dark:text-white">
                      {formatBDT(course.fee)}
                    </span>
                    <div className="flex items-center gap-2">
                      <Link
                        to={`/courses/${course.slug}`}
                        className="px-3 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
                      >
                        Details
                      </Link>
                      <Link
                        to={`/courses/${course.slug}?enroll=1`}
                        className="px-3 py-1.5 rounded-lg bg-blue-900 text-white dark:bg-blue-600 text-xs font-medium hover:bg-blue-800 whitespace-nowrap shrink-0"
                      >
                        Enroll
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
}
