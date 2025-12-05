// src/components/Categorias.js
import { useState, useEffect, useRef } from 'react';
import { supabase } from '../../supabaseClient'; // Ajusta la ruta
import { DataTable } from 'primereact/datatable';
import { Column } from "primereact/column";
import { Button } from "primereact/button";
import { Dialog } from "primereact/dialog";
import { InputText } from "primereact/inputtext";
import { Toast } from "primereact/toast";
import { confirmDialog, ConfirmDialog } from "primereact/confirmdialog";
import { classNames } from "primereact/utils";
import { CCard, CCardBody, CCardHeader, CRow } from "@coreui/react";

const Categorias = () => {
  const [categorias, setCategorias] = useState([]);
  const [categoriaDialog, setCategoriaDialog] = useState(false);
  const [categoriaActual, setCategoriaActual] = useState({
    nombre: "",
    idestatus: 1,
  });
  const [submitted, setSubmitted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [globalLoading, setGlobalLoading] = useState(false);
  const toast = useRef(null);

  // 🔹 Cargar categorías
  const cargarCategorias = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("categorias")
        .select("id, nombre, idestatus")
        .order("id", { ascending: false });

      if (error) throw error;
      setCategorias(data || []);
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudieron cargar las categorías.", life: 3000 });
    } finally {
      setLoading(false);
    }
  };

  // ➕ Nueva categoría
  const abrirNuevo = () => {
    setCategoriaActual({ nombre: "", idestatus: 1 });
    setSubmitted(false);
    setCategoriaDialog(true);
  };

  // ✏️ Editar
  const editarCategoria = (cat) => {
    setCategoriaActual({ ...cat });
    setSubmitted(false);
    setCategoriaDialog(true);
  };

  // 💾 Guardar
  const guardarCategoria = async () => {
    setSubmitted(true);
    const { nombre, idestatus } = categoriaActual;

    if (!nombre?.trim()) {
      toast.current?.show({ severity: "warn", summary: "Advertencia", detail: "El nombre es obligatorio.", life: 2000 });
      return;
    }

    setGlobalLoading(true);
    try {
      let error;
      if (categoriaActual.id) {
        // ✏️ Actualizar
        ({ error } = await supabase
          .from("categorias")
          .update({ nombre: nombre.trim(), idestatus })
          .eq("id", categoriaActual.id));
      } else {
        // ➕ Crear → sin id
        ({ error } = await supabase
          .from("categorias")
          .insert([{ nombre: nombre.trim(), idestatus }]));
      }

      if (error) throw error;

      toast.current?.show({
        severity: "success",
        summary: "Éxito",
        detail: `Categoría ${categoriaActual.id ? "actualizada" : "creada"} correctamente.`,
        life: 2000,
      });

      setCategoriaDialog(false);
      cargarCategorias();
    } catch (err) {
      toast.current?.show({ severity: "error", summary: "Error", detail: err.message, life: 3000 });
    } finally {
      setGlobalLoading(false);
    }
  };

  // 🗑️ Eliminar
  const eliminarCategoria = (cat) => {
    confirmDialog({
      message: `¿Eliminar la categoría "${cat.nombre}"?`,
      header: "Confirmar eliminación",
      icon: "pi pi-exclamation-triangle",
      acceptLabel: "Sí, eliminar",
      rejectLabel: "Cancelar",
      acceptClassName: "p-button-danger",
      accept: async () => {
        try {
          const { error } = await supabase.from("categorias").delete().eq("id", cat.id);
          if (error) throw error;
          toast.current?.show({ severity: "success", summary: "Eliminado", detail: "Categoría eliminada.", life: 2000 });
          cargarCategorias();
        } catch (err) {
          toast.current?.show({ severity: "error", summary: "Error", detail: "No se pudo eliminar.", life: 3000 });
        }
      },
    });
  };

  // 🖼️ Plantillas
  const estatusBodyTemplate = (rowData) => (rowData.idestatus === 1 ? "Activo" : "Inactivo");
  const accionesBodyTemplate = (rowData) => (
    <div className="flex gap-2 justify-content-center">
      <Button icon="pi pi-pencil" className="p-button-warning p-button-sm" onClick={() => editarCategoria(rowData)} />
      <Button icon="pi pi-trash" className="p-button-danger p-button-sm" onClick={() => eliminarCategoria(rowData)} />
    </div>
  );

  // 📝 Diálogo footer
  const dialogFooter = (
    <>
      <Button label="Cancelar" icon="pi pi-times" className="p-button-text" onClick={() => setCategoriaDialog(false)} disabled={globalLoading} />
      <Button label="Guardar" icon="pi pi-check" className="p-button-success" onClick={guardarCategoria} loading={globalLoading} />
    </>
  );

  // 🔄 Cargar al inicio
  useEffect(() => {
    cargarCategorias();
  }, []);

  return (





    <div className="card container">
      <Toast ref={toast} />
      <ConfirmDialog />
     
        <div className="d-flex justify-content-between align-items-center p-3">
          <h4>Categorías</h4>
          <Button label="Nueva Categoría" icon="pi pi-plus" className="p-button-primary" onClick={abrirNuevo} />
        </div>
  
      <div className="card">
        <DataTable
          value={categorias}
          loading={loading}
          paginator
          rows={10}
          rowsPerPageOptions={[5, 10, 25]}
          tableStyle={{ minWidth: '30rem' }}
          emptyMessage="No hay categorías registradas."
        >
          <Column field="id" header="ID" sortable style={{ width: '80px' }} />
          <Column field="nombre" header="Nombre" sortable />
          <Column field="idestatus" header="Estatus" body={estatusBodyTemplate} style={{ width: '120px' }} />
          <Column header="Acciones" body={accionesBodyTemplate} style={{ width: '140px', textAlign: 'center' }} />
        </DataTable>
      </div>

      {/* Diálogo */}
      <Dialog
        visible={categoriaDialog}
        style={{ width: '450px' }}
        header={categoriaActual.id ? "Editar Categoría" : "Nueva Categoría"}
        modal
        className="p-fluid"
        footer={dialogFooter}
        onHide={() => setCategoriaDialog(false)}
      >
        <div className="field">
          <label className="font-bold text-danger">Nombre *</label>
          <InputText
            value={categoriaActual.nombre}
            onChange={(e) => setCategoriaActual({ ...categoriaActual, nombre: e.target.value })}
            className={classNames({ 'p-invalid': submitted && !categoriaActual.nombre?.trim() })}
          />
          {submitted && !categoriaActual.nombre?.trim() && <small className="p-error">Nombre es obligatorio.</small>}
        </div>

        <div className="field">
          <label>Estatus</label>

          <div className="flex align-items-center">
            <div className="flex align-items-center mr-4">
              <label className="mr-2 me-2">Activo</label>
              <input
                type="radio"
                name="estatus"
                value={1}
                checked={categoriaActual.idestatus === 1}
                onChange={(e) => setCategoriaActual({ ...categoriaActual, idestatus: Number(e.target.value) })}
              />
            </div>
            <div className="flex align-items-center">
              <label className="mr-2 me-2">Inactivo</label>
              <input
                type="radio"
                name="estatus"
                value={2}
                checked={categoriaActual.idestatus === 2}
                onChange={(e) => setCategoriaActual({ ...categoriaActual, idestatus: Number(e.target.value) })}
              />
            </div>
          </div>
        </div>
      </Dialog>
    </div>


  );
};

export default Categorias;