import { Routes, Route } from "react-router-dom";
import ErrorBoundary from "./components/ErrorBoundary.jsx";
import Layout from "./components/Layout.jsx";
import RequireAuth from "./components/RequireAuth.jsx";
import Home from "./pages/Home.jsx";
import Pantry from "./pages/Pantry.jsx";
import PantryAdd from "./pages/PantryAdd.jsx";
import PantryItem from "./pages/PantryItem.jsx";
import Recipe from "./pages/Recipe.jsx";
import List from "./pages/List.jsx";
import Insights from "./pages/Insights.jsx";
import Profile from "./pages/Profile.jsx";
import Login from "./pages/Login.jsx";
import Register from "./pages/Register.jsx";
import About from "./pages/About.jsx";
import NotFound from "./pages/NotFound.jsx";

// One shared Layout (header + footer); each route renders inside <Outlet/>
export default function App() {
  return (
    <ErrorBoundary>
    <Routes>
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        {/* страницы, которым нужен вход в аккаунт (рецепты тоже: они сверяются с кладовой пользователя) */}
        <Route element={<RequireAuth />}>
          <Route path="/recipe" element={<Recipe />} />
          <Route path="/pantry" element={<Pantry />} />
          <Route path="/pantry/add" element={<PantryAdd />} />
          <Route path="/pantry/:id" element={<PantryItem />} />
          <Route path="/list" element={<List />} />
          <Route path="/insights" element={<Insights />} />
          <Route path="/profile" element={<Profile />} />
        </Route>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/about" element={<About />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
    </ErrorBoundary>
  );
}
