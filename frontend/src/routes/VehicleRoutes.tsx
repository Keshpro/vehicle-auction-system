import {
  Routes,
  Route,
  Navigate,
} from "react-router-dom";

import VehicleListPage from "../pages/VehicleListPage";
import AddVehiclePage from "../pages/AddVehiclePage";
import EditVehiclePage from "../pages/EditVehiclePage";
import VehicleDetailsPage from "../pages/VehicleDetailsPage";
import BrowseVehiclesPage from "../pages/BrowseVehiclesPage";
import BrandVehiclesPage from "../pages/BrandVehiclesPage";
import ConsignorManagementPage from "../pages/ConsignorManagementPage";
import YardManagementPage from "../pages/YardManagementPage";

export default function VehicleRoutes() {
  return (
    <Routes>

      {/* Browse Vehicles */}

      <Route
        index
        element={<BrowseVehiclesPage />}
      />

      <Route
        path="browse"
        element={<BrowseVehiclesPage />}
      />

      {/* Brand Vehicles */}

      <Route
        path="brand/:brand"
        element={<BrandVehiclesPage />}
      />

      {/* Vehicle Management */}

      <Route
        path="manage"
        element={<VehicleListPage />}
      />

      <Route
        path="list"
        element={<VehicleListPage />}
      />

      {/* Add Vehicle */}

      <Route
        path="add"
        element={<AddVehiclePage />}
      />

      {/* Edit Vehicle */}

      <Route
        path="edit/:id"
        element={<EditVehiclePage />}
      />

      <Route
        path=":id/edit"
        element={<EditVehiclePage />}
      />

      {/* Consignor Management */}

      <Route
        path="consignors"
        element={<ConsignorManagementPage />}
      />

      {/* Yard Location Management */}

      <Route
        path="yards"
        element={<YardManagementPage />}
      />

      {/* Reports - Pending */}

      <Route
        path="reports"
        element={
          <Navigate
            to="/vehicles/manage"
            replace
          />
        }
      />

      {/* Vehicle Details */}

      <Route
        path=":id"
        element={<VehicleDetailsPage />}
      />

      {/* Invalid Routes */}

      <Route
        path="*"
        element={
          <Navigate
            to="/vehicles/manage"
            replace
          />
        }
      />

    </Routes>
  );
}