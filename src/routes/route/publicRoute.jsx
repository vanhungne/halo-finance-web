import ROUTES from "..";
import HomePage from "../../pages/HomePage";
import PrivacyPolicyPage from "../../pages/public/PrivacyPolicyPage";
import TermsOfServicePage from "../../pages/public/TermsOfServicePage";
import DeleteAccountRequestPage from "../../pages/public/DeleteAccountRequestPage";
import { lazy, Suspense } from 'react';
import { useLanguage } from '../../contexts/LanguageContext';

const ToolsPage = lazy(() => import('../../pages/tools/ToolsPage'));
const GroupSplitPage = lazy(() => import('../../pages/groupSplit/GroupSplitPage'));

function RouteLoadingFallback({ kind }) {
    const { isEnglish } = useLanguage();
    if (kind === 'tools') {
        return <p>{isEnglish ? 'Opening tools…' : 'Đang mở công cụ…'}</p>;
    }
    return (
        <div className="min-h-[50vh] flex items-center justify-center text-sm text-slate-500">
            {isEnglish ? 'Loading Split Bills...' : 'Đang tải Split Bills...'}
        </div>
    );
}

const publicRoute = [
    { path: '/tools/*', element: <Suspense fallback={<RouteLoadingFallback kind="tools" />}><ToolsPage /></Suspense> },
    {
        path: ROUTES.HOME_PAGE,
        element: <HomePage />,
    },
    {
        path: ROUTES.PRIVACY_PAGE,
        element: <PrivacyPolicyPage />,
    },
    {
        path: ROUTES.TERMS_PAGE,
        element: <TermsOfServicePage />,
    },
    {
        path: ROUTES.DELETE_ACCOUNT_PAGE,
        element: <DeleteAccountRequestPage />,
    },
    {
        path: ROUTES.GROUP_SPLIT_PAGE,
        element: (
            <Suspense fallback={<RouteLoadingFallback kind="split" />}>
                <GroupSplitPage />
            </Suspense>
        ),
    },
    {
        path: ROUTES.GROUP_SPLIT_DETAIL_PAGE,
        element: (
            <Suspense fallback={<RouteLoadingFallback kind="split" />}>
                <GroupSplitPage />
            </Suspense>
        ),
    },
    {
        path: '/chia-tien-nhom',
        element: (
            <Suspense fallback={<RouteLoadingFallback kind="split" />}>
                <GroupSplitPage />
            </Suspense>
        ),
    },
]

export default publicRoute;
