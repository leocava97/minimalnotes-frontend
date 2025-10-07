import { useState, useEffect } from "react";
import axios from "axios";
import NoteEditor from "./NoteEditor";
import { Container, Row, Col, Card, Button, Form, ListGroup } from "react-bootstrap";
import 'bootstrap-icons/font/bootstrap-icons.css';

const API_URL = "http://localhost:1337/api/notes";

const today = () => {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${day}-${month}-${d.getFullYear()}`;
};

export default function App() {
  const [notes, setNotes] = useState([]);
  const [current, setCurrent] = useState({
    id: null,
    documentId: null,
    title: "",
    content: "",
    date: today(),
  });
  const [selectedNote, setSelectedNote] = useState(null);
  const [isEditing, setIsEditing] = useState(false);
  const [loading, setLoading] = useState(false);

  // Carica le note dal backend
  const fetchNotes = async () => {
    try {
      const res = await axios.get(API_URL);
      console.log("Response Strapi completa:", res.data);

      let fetchedNotes = [];
      if (res.data.data && Array.isArray(res.data.data)) {
        fetchedNotes = res.data.data.filter(n => n && n.id);
      } else if (Array.isArray(res.data)) {
        fetchedNotes = res.data.filter(n => n && n.id);
      }

      setNotes(fetchedNotes);
    } catch (err) {
      console.error("Errore nel caricamento delle note:", err);
      alert("Errore nel caricamento delle note. Verifica che Strapi sia avviato.");
    }
  };

  // Salva o aggiorna una nota
  const saveNote = async () => {
    if (!current.title.trim() || !current.content.trim() || !current.date) {
      alert("Compila titolo, contenuto e data!");
      return;
    }

    setLoading(true);
    try {
      const payload = {
        data: {
          title: current.title,
          content: current.content,
          date: current.date,
        },
      };

      if (current.documentId) {
        // Aggiorna nota esistente
        await axios.put(`${API_URL}/${current.documentId}`, payload);
        alert("Nota aggiornata con successo!");

        // Aggiorna la nota selezionata con i nuovi dati
        const updatedNote = {
          ...selectedNote,
          title: current.title,
          content: current.content,
          date: current.date,
        };
        setSelectedNote(updatedNote);
        setIsEditing(false);
      } else {
        // Crea nuova nota
        const response = await axios.post(API_URL, payload);
        alert("Nota salvata con successo!");

        // Seleziona e mostra la nota appena creata
        if (response.data.data) {
          setSelectedNote(response.data.data);
        }
        setIsEditing(false);
      }

      setCurrent({ id: null, documentId: null, title: "", content: "", date: today() });
      await fetchNotes();
    } catch (err) {
      console.error("Errore durante il salvataggio:", err);
      alert(`Errore durante il salvataggio: ${err.response?.data?.error?.message || err.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Apre una nota per visualizzarla
  const openNote = (note) => {
    if (!note || !note.id) return;

    setSelectedNote(note);
    setCurrent({
      id: note.id,
      documentId: note.documentId,
      title: note.title || "",
      content: note.content || "",
      date: note.date || today(),
    });
    setIsEditing(false);
  };

  // Passa alla modalità modifica
  const startEditing = () => {
    setIsEditing(true);
  };

  // Inizia a creare una nuova nota
  const startNewNote = () => {
    setSelectedNote(null);
    setCurrent({ id: null, documentId: null, title: "", content: "", date: today() });
    setIsEditing(true);
  };

  // Chiude la nota/editor
  const closeNote = () => {
    setSelectedNote(null);
    setCurrent({ id: null, documentId: null, title: "", content: "", date: today() });
    setIsEditing(false);
  };

  // Elimina una nota
  const deleteNote = async (documentId, e) => {
    e.stopPropagation();

    if (!documentId) return;

    if (!window.confirm("Sei sicuro di voler eliminare questa nota?")) {
      return;
    }

    try {
      await axios.delete(`${API_URL}/${documentId}`);

      // Se stavi visualizzando questa nota, chiudi tutto
      if (selectedNote?.documentId === documentId) {
        closeNote();
      }

      await fetchNotes();
      alert("Nota eliminata con successo!");
    } catch (err) {
      console.error("Errore durante l'eliminazione:", err);
      alert(`Errore durante l'eliminazione: ${err.response?.data?.error?.message || err.message}`);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  return (
    <Container fluid className="my-4 px-4">
      <div style={{ maxWidth: '1440px', margin: '0 auto' }}>
        <h1 className="mb-4">Minimal Notes</h1>

        <Row>
          {/* Colonna sinistra: Lista note (1/3) */}
          <Col lg={4} className="mb-4">
            <Card className="border-0 shadow-sm">
              <Card.Header className="d-flex justify-content-between align-items-center bg-white border-0">
                <h5 className="mb-0">Le tue note</h5>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={startNewNote}
                >
                  <i className="bi bi-plus-lg me-1"></i>
                  Nuova
                </Button>
              </Card.Header>
              <ListGroup variant="flush" style={{ maxHeight: '70vh', overflowY: 'auto' }}>
                {notes.length === 0 ? (
                  <ListGroup.Item className="border-0">
                    <p className="text-muted mb-0 small">Nessuna nota ancora.</p>
                  </ListGroup.Item>
                ) : (
                  notes.map((note) => {
                    if (!note || !note.id) return null;

                    const isActive = selectedNote?.id === note.id && !isEditing;

                    return (
                      <ListGroup.Item
                        key={note.id}
                        action
                        active={isActive}
                        onClick={() => openNote(note)}
                        style={{ cursor: 'pointer' }}
                        className="py-3 border-0 border-bottom"
                      >
                        <div className="d-flex justify-content-between align-items-start">
                          <div style={{ flex: 1, minWidth: 0 }}>
                            <h6 className="mb-1 text-truncate">{note.title || "Senza titolo"}</h6>
                            <small style={{ fontSize: '12px' }}>
                              {note.date || today()}
                            </small>
                          </div>
                          <Button
                            className="btn-icon-only btn-delete"
                            size="sm"
                            onClick={(e) => deleteNote(note.documentId, e)}
                          >
                            <i className="bi bi-trash"></i>
                          </Button>
                        </div>
                      </ListGroup.Item>
                    );
                  })
                )}
              </ListGroup>
            </Card>
          </Col>

          {/* Colonna destra: Preview/Editor (2/3) */}
          <Col lg={8}>
            {!selectedNote && !isEditing ? (
              // Stato vuoto
              <Card className="text-center border-0 shadow-sm h-100 d-flex align-items-center justify-content-center">
                <Card.Body className="py-5 px-4">
                  <i className="bi bi-journal-text text-muted mb-3" style={{ fontSize: '3rem' }}></i>
                  <h3 className="text-muted mb-4">Seleziona una nota o creane una nuova</h3>
                  <Button variant="primary" size="lg" onClick={startNewNote}>
                    <i className="bi bi-plus-lg me-2"></i>
                    Crea nuova nota
                  </Button>
                </Card.Body>
              </Card>
            ) : isEditing ? (
              // Modalità Editor
              <Card className="border-0 shadow-sm h-100">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-center mb-3">
                    <Card.Title className="mb-0">
                      {current.documentId ? "Modifica nota" : "Nuova nota"}
                    </Card.Title>
                    <Button
                      className="btn-icon-only"
                      size="sm"
                      onClick={closeNote}
                    >
                      <i className="bi bi-x-lg"></i>
                    </Button>
                  </div>

                  {/* Form titolo */}
                  <Form.Group className="mb-3">
                    <Form.Label>Titolo</Form.Label>
                    <Form.Control
                      type="text"
                      placeholder="Titolo della nota..."
                      value={current.title}
                      onChange={(e) => setCurrent({ ...current, title: e.target.value })}
                    />
                  </Form.Group>

                  {/* Form data */}
                  <Form.Group className="mb-3">
                    <Form.Label>Data</Form.Label>
                    <Form.Control
                      type="date"
                      value={current.date}
                      onChange={(e) => setCurrent({ ...current, date: e.target.value })}
                    />
                  </Form.Group>

                  {/* Editor contenuto */}
                  <Form.Group className="mb-3">
                    <Form.Label>Contenuto</Form.Label>
                    <NoteEditor
                      value={current.content}
                      onChange={(val) => setCurrent({ ...current, content: val })}
                    />
                  </Form.Group>

                  {/* Bottoni */}
                  <div className="d-flex gap-2">
                    <Button
                      variant="primary"
                      onClick={saveNote}
                      disabled={loading}
                      style={{ flex: 1 }}
                    >
                      <i className="bi bi-check-lg me-2"></i>
                      {loading ? "Salvando..." : (current.documentId ? "Salva modifiche" : "Salva nota")}
                    </Button>
                    <Button
                      variant="outline-secondary"
                      onClick={closeNote}
                    >
                      Annulla
                    </Button>
                  </div>
                </Card.Body>
              </Card>
            ) : (
              // Modalità Preview
              <Card className="border-0 shadow-sm h-100">
                <Card.Body>
                  <div className="d-flex justify-content-between align-items-start mb-3">
                    <div>
                      <Card.Title className="mb-1">{selectedNote.title || "Senza titolo"}</Card.Title>
                      <Card.Subtitle className="text-muted" style={{ fontSize: '13px' }}>
                        {selectedNote.date || today()}
                      </Card.Subtitle>
                    </div>
                    <div className="d-flex gap-2">
                      <Button
                        className="btn-icon-only"
                        size="sm"
                        onClick={startEditing}
                        title="Modifica"
                      >
                        <i className="bi bi-pencil"></i>
                      </Button>
                      <Button
                        className="btn-icon-only"
                        size="sm"
                        onClick={closeNote}
                        title="Chiudi"
                      >
                        <i className="bi bi-x-lg"></i>
                      </Button>
                    </div>
                  </div>

                  <div
                    className="preview-content"
                    dangerouslySetInnerHTML={{ __html: selectedNote.content || "" }}
                    style={{
                      minHeight: '300px',
                      maxHeight: '65vh',
                      overflowY: 'auto',
                      padding: '1.5rem',
                      borderRadius: '8px',
                      lineHeight: '1.6'
                    }}
                  />
                </Card.Body>
              </Card>
            )}
          </Col>
        </Row>
      </div>
    </Container>
  );
}
