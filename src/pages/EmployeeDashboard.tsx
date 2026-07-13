import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import {
  FileText,
  Clock,
  CheckCircle,
  AlertCircle,
  Users,
  BarChart3,
  TrendingUp,
  Calendar
} from 'lucide-react'
import { formatDate } from '@/lib/utils'

// Mock data - ids match the internal surveys in src/data/mockData.ts so
// starting/continuing a survey opens the real survey in SurveyViewer.
const mockAssignedSurveys = [
  {
    id: 'survey-1',
    title: 'استطلاع رضا الموظفين 2024',
    description: 'قياس مستوى رضا الموظفين عن بيئة العمل والخدمات المقدمة',
    department: 'جميع الأقسام',
    status: 'not_started',
    deadline: '2024-12-31T23:59:59Z',
    estimated_time: '10 دقائق',
    created_at: '2024-11-15T10:30:00Z',
  },
  {
    id: 'survey-5',
    title: 'التقييم الفصلي للأداء - الربع الرابع',
    description: 'تقييم الأداء الوظيفي للربع الرابع من عام 2024',
    department: 'جميع الأقسام',
    status: 'in_progress',
    deadline: '2024-12-30T23:59:59Z',
    estimated_time: '15 دقيقة',
    created_at: '2024-12-01T14:30:00Z',
    progress: 60,
  },
  {
    id: 'survey-3',
    title: 'تقييم برنامج التدريب على السلامة المهنية',
    description: 'قياس مدى فعالية برنامج التدريب الأخير على السلامة المهنية',
    department: 'العمليات',
    status: 'completed',
    deadline: '2024-11-30T23:59:59Z',
    estimated_time: '8 دقائق',
    created_at: '2024-10-15T09:15:00Z',
    completed_at: '2024-11-24T16:30:00Z',
  },
]

const mockStats = {
  assigned_surveys: 3,
  completed_surveys: 1,
  pending_surveys: 2,
  overdue_surveys: 0,
  total_responses: 1,
  average_completion_time: '12 دقيقة',
}

export default function EmployeeDashboard() {
  const { t } = useTranslation()
  const navigate = useNavigate()
  const [assignedSurveys] = useState(mockAssignedSurveys)
  const [stats] = useState(mockStats)

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'bg-green-100 text-green-800'
      case 'in_progress':
        return 'bg-blue-100 text-blue-800'
      case 'not_started':
        return 'bg-gray-100 text-gray-800'
      case 'overdue':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return t('employeeDashboard.status.completed')
      case 'in_progress':
        return t('employeeDashboard.status.inProgress')
      case 'not_started':
        return t('employeeDashboard.status.notStarted')
      case 'overdue':
        return t('employeeDashboard.status.overdue')
      default:
        return t('employeeDashboard.status.unknown')
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4" />
      case 'in_progress':
        return <Clock className="h-4 w-4" />
      case 'not_started':
        return <AlertCircle className="h-4 w-4" />
      case 'overdue':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <FileText className="h-4 w-4" />
    }
  }

  const isOverdue = (deadline: string) => {
    return new Date(deadline) < new Date()
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">{t('employeeDashboard.title')}</h1>
          <p className="text-muted-foreground">
            {t('employeeDashboard.subtitle')}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline">
            <BarChart3 className="h-4 w-4 me-2" />
            {t('employeeDashboard.viewReports')}
          </Button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('employeeDashboard.stats.assignedSurveys')}</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.assigned_surveys}</div>
            <p className="text-xs text-muted-foreground">
              {stats.pending_surveys} {t('employeeDashboard.stats.pending')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('employeeDashboard.stats.completed')}</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.completed_surveys}</div>
            <p className="text-xs text-muted-foreground">
              {t('employeeDashboard.stats.outOf')} {stats.assigned_surveys}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('employeeDashboard.stats.overdue')}</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.overdue_surveys}</div>
            <p className="text-xs text-muted-foreground">
              {t('employeeDashboard.stats.needsCompletion')}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t('employeeDashboard.stats.avgCompletionTime')}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{stats.average_completion_time}</div>
            <p className="text-xs text-muted-foreground">
              {t('employeeDashboard.stats.perSurvey')}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Assigned Surveys */}
      <Card>
        <CardHeader>
          <CardTitle>{t('employeeDashboard.assignedSurveys.title')}</CardTitle>
          <CardDescription>
            {t('employeeDashboard.assignedSurveys.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {assignedSurveys.map((survey) => {
              const overdue = isOverdue(survey.deadline)
              const currentStatus = overdue && survey.status !== 'completed' ? 'overdue' : survey.status

              return (
                <div
                  key={survey.id}
                  className="flex flex-col gap-3 p-4 border rounded-lg hover:bg-muted/50 transition-colors sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-start gap-4 min-w-0">
                    <div className="flex-shrink-0 mt-1 sm:mt-0">
                      {getStatusIcon(currentStatus)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-medium">{survey.title}</h3>
                        <Badge className={getStatusColor(currentStatus)}>
                          {getStatusText(currentStatus)}
                        </Badge>
                        {overdue && survey.status !== 'completed' && (
                          <Badge variant="destructive">{t('employeeDashboard.status.overdue')}</Badge>
                        )}
                      </div>
                      <p className="text-sm text-muted-foreground mt-1">
                        {survey.description}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                        <span className="flex items-center">
                          <Users className="h-3 w-3 me-1" />
                          {survey.department}
                        </span>
                        <span className="flex items-center">
                          <Clock className="h-3 w-3 me-1" />
                          {survey.estimated_time}
                        </span>
                        <span className="flex items-center">
                          <Calendar className="h-3 w-3 me-1" />
                          {t('employeeDashboard.deadline')}: {formatDate(survey.deadline)}
                        </span>
                      </div>
                      {survey.status === 'in_progress' && survey.progress && (
                        <div className="mt-2">
                          <div className="flex items-center justify-between text-xs text-muted-foreground mb-1">
                            <span>{t('employeeDashboard.progress')}</span>
                            <span>{survey.progress}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-primary h-2 rounded-full transition-all duration-300"
                              style={{ width: `${survey.progress}%` }}
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
                    {survey.status === 'completed' ? (
                      <div className="text-end">
                        <p className="text-sm text-green-600 font-medium">{t('employeeDashboard.status.completed')}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(survey.completed_at || '')}
                        </p>
                      </div>
                    ) : (
                      <Button
                        variant={currentStatus === 'overdue' ? 'destructive' : 'default'}
                        size="sm"
                        onClick={() => navigate(`/employee/survey/${survey.id}`)}
                      >
                        {currentStatus === 'in_progress' ? t('employeeDashboard.continue') : t('employeeDashboard.startSurvey')}
                      </Button>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {assignedSurveys.length === 0 && (
            <div className="text-center py-8">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-medium mb-2">{t('employeeDashboard.noSurveys.title')}</h3>
              <p className="text-muted-foreground">
                {t('employeeDashboard.noSurveys.description')}
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Completed Surveys */}
      <Card>
        <CardHeader>
          <CardTitle>{t('employeeDashboard.completedSurveys.title')}</CardTitle>
          <CardDescription>
            {t('employeeDashboard.completedSurveys.description')}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {assignedSurveys
              .filter(survey => survey.status === 'completed')
              .map((survey) => (
                <div
                  key={survey.id}
                  className="flex flex-col gap-3 p-4 border rounded-lg bg-green-50/50 sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-4 min-w-0">
                    <CheckCircle className="h-5 w-5 text-green-600 shrink-0" />
                    <div className="min-w-0">
                      <h3 className="font-medium">{survey.title}</h3>
                      <p className="text-sm text-muted-foreground">
                        {t('employeeDashboard.completedAt')} {formatDate(survey.completed_at || '')}
                      </p>
                    </div>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    className="self-end sm:self-auto shrink-0"
                    onClick={() => navigate(`/employee/survey/${survey.id}`)}
                  >
                    {t('employeeDashboard.viewDetails')}
                  </Button>
                </div>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
