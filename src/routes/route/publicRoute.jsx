import ROUTES from "..";
import HomePage from "../../pages/HomePage";
import PrivacyPolicyPage from "../../pages/public/PrivacyPolicyPage";
import TermsOfServicePage from "../../pages/public/TermsOfServicePage";
import DeleteAccountRequestPage from "../../pages/public/DeleteAccountRequestPage";
import { lazy, Suspense } from 'react';
import RouteLoadingFallback from './RouteLoadingFallback';

const ToolsPage = lazy(() => import('../../pages/tools/ToolsPage'));
const GroupSplitPage = lazy(() => import('../../pages/groupSplit/GroupSplitPage'));
const CheckoutPage = lazy(() => import('../../pages/public/CheckoutPage'));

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
        // Plan checkout opened from the app; the page is not indexed and keeps its session in memory only.
        path: ROUTES.CHECKOUT_PAGE,
        element: <Suspense fallback={<RouteLoadingFallback kind="checkout" />}><CheckoutPage /></Suspense>,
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
