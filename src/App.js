import React, { useState, useEffect } from 'react';
import { DndProvider, useDrag, useDrop } from 'react-dnd';
import { HTML5Backend } from 'react-dnd-html5-backend';
import './App.css';
import { AiOutlineDelete, AiOutlineEdit } from 'react-icons/ai';
import { BsCheckLg } from 'react-icons/bs';

// Composant de tâche avec glisser-déposer
const Task = ({ task, index, moveTask, handleEdit, handleDeleteTodo, handleComplete }) => {
  // Utilisation de useDrag pour permettre le glissement de la tâche
  const [, ref] = useDrag({
    type: 'TASK', // Type de l'élément glissable
    item: { index }, // Données de l'élément glissé (ici, l'index de la tâche)
  });

  // Utilisation de useDrop pour permettre le dépôt de la tâche
  const [, drop] = useDrop({
    accept: 'TASK', // Type d'élément accepté pour le dépôt
    hover: (draggedItem) => {
      // Fonction appelée lorsqu'une tâche est survolée par une autre tâche glissée
      if (draggedItem.index !== index) {
        moveTask(draggedItem.index, index); // Déplacer la tâche
        draggedItem.index = index; // Mettre à jour l'index de la tâche glissée
      }
    },
  });

  return (
    // Référence pour le glisser-déposer
    <div ref={(node) => ref(drop(node))} className="todo-list-item">
      <div>
        {/* Affichage du titre, de la description, de la date d'échéance et de la priorité */}
        <h3>{task.title.toUpperCase()}</h3>
        <p>{task.description}</p>
        <p>
          <small>Date et heure d'échéance : {new Date(task.dueDate).toLocaleString()}</small>
        </p>
        <p>
          <small>Priorité : {task.priority}</small>
        </p>
      </div>
      <div>
        {/* Icônes pour supprimer, compléter et éditer la tâche */}
        <AiOutlineDelete
          className="icon"
          onClick={() => handleDeleteTodo(index)}
          title="Delete?"
        />
        <BsCheckLg
          className="check-icon"
          onClick={() => handleComplete(index)}
          title="Complete?"
        />
        <AiOutlineEdit
          className="check-icon"
          onClick={() => handleEdit(index, task)}
          title="Edit?"
        />
      </div>
    </div>
  );
};

function App() {
  // ==================== États ====================
  const [isCompleteScreen, setIsCompleteScreen] = useState(false); // État pour afficher les tâches complétées ou non
  const [allTodos, setTodos] = useState([]); // Liste des tâches en cours
  const [newTitle, setNewTitle] = useState(''); // Titre de la nouvelle tâche
  const [newDescription, setNewDescription] = useState(''); // Description de la nouvelle tâche
  const [dueDate, setDueDate] = useState(''); // Date d'échéance de la nouvelle tâche
  const [priority, setPriority] = useState('low'); // Priorité de la nouvelle tâche
  const [completedTodos, setCompletedTodos] = useState([]); // Liste des tâches complétées
  const [currentEdit, setCurrentEdit] = useState(null); // Index de la tâche en cours d'édition
  const [currentEditedItem, setCurrentEditedItem] = useState({
    title: '',
    description: '',
    dueDate: '',
    priority: 'low',
  }); // Données de la tâche en cours d'édition
  const [errorMessage, setErrorMessage] = useState(''); // Message d'erreur

  // ==================== Fonctions utilitaires ====================
  const showError = (message) => {
    setErrorMessage(message); // Afficher un message d'erreur
    setTimeout(() => {
      setErrorMessage(''); // Effacer le message d'erreur après 3 secondes
    }, 3000);
  };

  // ==================== Notifications ====================
  const checkForUpcomingTasks = () => {
    const now = new Date();
    const threshold = 1 * 60 * 1000; // Seuil de 1 minute pour les notifications

    // Parcourir toutes les tâches pour vérifier les échéances proches
    allTodos.forEach((task) => {
      const taskDueDate = new Date(task.dueDate);
      const timeDifference = taskDueDate - now;

      if (timeDifference > 0 && timeDifference <= threshold && !task.notified) {
        // Afficher une notification si la tâche est due dans moins de 1 minute
        showNotification(`Tâche à venir : ${task.title}`, {
          body: `La tâche "${task.title}" est due à ${taskDueDate.toLocaleTimeString()}.`,
        });

        // Marquer la tâche comme notifiée
        const updatedTodos = allTodos.map((t) =>
          t === task ? { ...t, notified: true } : t
        );
        setTodos(updatedTodos);
      }
    });
  };

  const showNotification = (title, options) => {
    // Afficher une notification si la permission est accordée
    if (Notification.permission === 'granted') {
      new Notification(title, options);
    } else if (Notification.permission !== 'denied') {
      // Demander la permission si elle n'a pas encore été demandée
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          new Notification(title, options);
        }
      });
    }
  };

  // ==================== Effets ====================
  useEffect(() => {
    // Demander la permission pour les notifications
    if (Notification.permission !== 'granted' && Notification.permission !== 'denied') {
      Notification.requestPermission();
    }

    // Vérifier les tâches à venir toutes les minutes
    const interval = setInterval(checkForUpcomingTasks, 60 * 1000); // Toutes les 60 secondes
    return () => clearInterval(interval); // Nettoyer l'intervalle lors du démontage du composant
  }, [allTodos]);

  useEffect(() => {
    // Charger les tâches depuis le localStorage au montage du composant
    const savedTodo = JSON.parse(localStorage.getItem('todolist')) || [];
    const savedCompletedTodo = JSON.parse(localStorage.getItem('completedTodos')) || [];
    setTodos(savedTodo);
    setCompletedTodos(savedCompletedTodo);
  }, []);

  useEffect(() => {
    // Sauvegarder les tâches dans le localStorage à chaque modification
    localStorage.setItem('todolist', JSON.stringify(allTodos));
  }, [allTodos]);

  useEffect(() => {
    // Sauvegarder les tâches complétées dans le localStorage à chaque modification
    localStorage.setItem('completedTodos', JSON.stringify(completedTodos));
  }, [completedTodos]);

  // ==================== Gestion des tâches ====================
  const handleAddTodo = () => {
    // Vérifier que le titre, la description et la date d'échéance sont renseignés
    if (!newTitle.trim()) {
      showError('Veuillez saisir un titre.');
      return;
    }
    if (!newDescription.trim()) {
      showError('Veuillez saisir une description.');
      return;
    }
    if (!dueDate) {
      showError('Veuillez sélectionner une date et une heure d\'échéance.');
      return;
    }

    const now = new Date();
    const selectedDueDate = new Date(dueDate);
    if (selectedDueDate < now) {
      showError('La date d\'échéance ne peut pas être dans le passé.');
      return;
    }

    // Créer une nouvelle tâche
    const newTodoItem = {
      title: newTitle,
      description: newDescription,
      dueDate: dueDate,
      priority: priority,
      notified: false,
    };

    // Ajouter la nouvelle tâche à la liste
    setTodos([...allTodos, newTodoItem]);
    // Réinitialiser les champs du formulaire
    setNewTitle('');
    setNewDescription('');
    setDueDate('');
    setPriority('low');
  };

  const handleDeleteTodo = (index) => {
    // Supprimer une tâche de la liste
    const reducedTodo = allTodos.filter((_, i) => i !== index);
    setTodos(reducedTodo);
  };

  const handleComplete = (index) => {
    // Marquer une tâche comme complétée
    const now = new Date();
    const completedOn = `${now.getDate()}-${now.getMonth() + 1}-${now.getFullYear()} à ${now.getHours()}:${now.getMinutes()}`;

    const filteredItem = {
      ...allTodos[index],
      completedOn,
    };

    // Ajouter la tâche complétée à la liste des tâches complétées
    setCompletedTodos([...completedTodos, filteredItem]);
    // Supprimer la tâche de la liste des tâches en cours
    handleDeleteTodo(index);
  };

  const handleDeleteCompletedTodo = (index) => {
    // Supprimer une tâche complétée
    const reducedTodo = completedTodos.filter((_, i) => i !== index);
    setCompletedTodos(reducedTodo);
  };

  const handleEdit = (index, item) => {
    // Passer en mode édition pour une tâche
    setCurrentEdit(index);
    setCurrentEditedItem({
      title: item.title,
      description: item.description,
      dueDate: item.dueDate,
      priority: item.priority,
    });
  };

  const handleUpdateToDo = () => {
    // Mettre à jour une tâche en cours d'édition
    const newToDo = [...allTodos];
    newToDo[currentEdit] = {
      ...newToDo[currentEdit],
      title: currentEditedItem.title,
      description: currentEditedItem.description,
      dueDate: currentEditedItem.dueDate,
      priority: currentEditedItem.priority,
    };
    setTodos(newToDo);
    setCurrentEdit(null); // Quitter le mode édition
  };

  const moveTask = (fromIndex, toIndex) => {
    // Déplacer une tâche dans la liste
    const updatedTodos = [...allTodos];
    const [movedTask] = updatedTodos.splice(fromIndex, 1);
    updatedTodos.splice(toIndex, 0, movedTask);
    setTodos(updatedTodos);
  };

  // ==================== Rendu JSX ====================
  return (
    <DndProvider backend={HTML5Backend}>
      <div className="App">
        <div className="todo-wrapper">
          <h1>My To Do List</h1>

          {/* Formulaire d'ajout de tâches */}
          <div className="todo-input">
            <div className="todo-input-item">
              <label htmlFor="title">Tâche :</label>
              <input
                type="text"
                id="title"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="Ajouter une tâche..."
              />
            </div>
            <div className="todo-input-item">
              <label htmlFor="description">Description :</label>
              <input
                type="text"
                id="description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Description de la tâche..."
              />
            </div>
            <div className="todo-input-item">
              <label htmlFor="due-date">Date et heure d'échéance :</label>
              <input
                type="datetime-local"
                id="due-date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
              />
            </div>
            <div className="todo-input-item">
              <label htmlFor="priority">Priorité :</label>
              <select
                id="priority"
                value={priority}
                onChange={(e) => setPriority(e.target.value)}
              >
                <option value="low">Faible</option>
                <option value="medium">Moyenne</option>
                <option value="high">Élevée</option>
              </select>
            </div>
            <div className="todo-input-item">
              <button type="button" onClick={handleAddTodo} className="primaryBtn">
                Add
              </button>
            </div>
            {errorMessage && <p className="error-message">{errorMessage}</p>}
          </div>

          {/* Boutons pour filtrer les tâches */}
          <div className="btn-area">
            <button
              className={`secondaryBtn ${!isCompleteScreen && 'active'}`}
              onClick={() => setIsCompleteScreen(false)}
            >
              Todo
            </button>
            <button
              className={`secondaryBtn ${isCompleteScreen && 'active'}`}
              onClick={() => setIsCompleteScreen(true)}
            >
              Completed
            </button>
          </div>

          {/* Liste des tâches */}
          <div className="todo-list">
            {isCompleteScreen === false &&
              allTodos.map((task, index) =>
                currentEdit === index ? (
                  // Mode édition pour une tâche
                  <div className="edit__wrapper" key={index}>
                    <input
                      type="datetime-local"
                      value={currentEditedItem.dueDate}
                      onChange={(e) =>
                        setCurrentEditedItem({ ...currentEditedItem, dueDate: e.target.value })
                      }
                    />
                    <button type="button" onClick={handleUpdateToDo} className="primaryBtn">
                      Update
                    </button>
                  </div>
                ) : (
                  // Affichage normal des tâches
                  <Task
                    key={index}
                    task={task}
                    index={index}
                    moveTask={moveTask}
                    handleEdit={handleEdit}
                    handleDeleteTodo={handleDeleteTodo}
                    handleComplete={handleComplete}
                  />
                )
              )}

            {isCompleteScreen === true &&
              completedTodos.map((item, index) => (
                // Affichage des tâches complétées
                <div className="todo-list-item" key={index}>
                  <div>
                    <h3>{item.title.toUpperCase()}</h3>
                    <p>{item.description}</p>
                    <p>
                      <small>Complétée le : {item.completedOn}</small>
                    </p>
                  </div>
                  <div>
                    <AiOutlineDelete
                      className="icon"
                      onClick={() => handleDeleteCompletedTodo(index)}
                      title="Delete?"
                    />
                  </div>
                </div>
              ))}
          </div>
        </div>

        {/* Footer */}
        <footer>
          &copy; 2025 Gestion des Tâches - Tous droits réservés.
        </footer>
      </div>
    </DndProvider>
  );
}

export default App;
