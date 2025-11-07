// services/fileDbService.ts

const DB_NAME = 'ExamModerationDB';
const STORE_NAME = 'files';
const DB_VERSION = 1;

interface StoredFile {
  id: string;
  name: string;
  type: string;
  data: Blob;
}

let db: IDBDatabase | null = null;

const openDb = (): Promise<IDBDatabase> => {
  return new Promise((resolve, reject) => {
    if (db) {
      return resolve(db);
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION);

    request.onerror = () => {
      console.error('IndexedDB error:', request.error);
      reject(new Error('Failed to open IndexedDB.'));
    };

    request.onsuccess = () => {
      db = request.result;
      resolve(db);
    };

    request.onupgradeneeded = (event) => {
      const dbInstance = (event.target as IDBOpenDBRequest).result;
      if (!dbInstance.objectStoreNames.contains(STORE_NAME)) {
        dbInstance.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
  });
};

export const saveFile = async (file: File): Promise<string> => {
  // Read file data into memory *before* starting the transaction
  const fileData = await file.arrayBuffer();
  
  const db = await openDb();
  const transaction = db.transaction(STORE_NAME, 'readwrite');
  const store = transaction.objectStore(STORE_NAME);
  const id = crypto.randomUUID();

  const fileToStore: StoredFile = {
    id,
    name: file.name,
    type: file.type,
    // Use the pre-read data to create the Blob
    data: new Blob([fileData], { type: file.type }),
  };

  return new Promise((resolve, reject) => {
    const request = store.put(fileToStore);
    request.onsuccess = () => resolve(id);
    request.onerror = () => {
        console.error('Failed to save file to IndexedDB:', request.error);
        reject(new Error('Failed to save file.'));
    };
  });
};

export const getFile = async (id: string): Promise<File | null> => {
  const db = await openDb();
  const transaction = db.transaction(STORE_NAME, 'readonly');
  const store = transaction.objectStore(STORE_NAME);

  return new Promise((resolve, reject) => {
    const request = store.get(id);
    request.onsuccess = () => {
      const storedFile = request.result as StoredFile | undefined;
      if (storedFile) {
        const file = new File([storedFile.data], storedFile.name, { type: storedFile.type });
        resolve(file);
      } else {
        resolve(null);
      }
    };
    request.onerror = () => {
        console.error('Failed to get file from IndexedDB:', request.error);
        reject(new Error('Failed to retrieve file.'));
    };
  });
};

export const deleteFile = async (id: string): Promise<void> => {
  const db = await openDb();
  const transaction = db.transaction(STORE_NAME, 'readwrite');
  const store = transaction.objectStore(STORE_NAME);

  return new Promise((resolve, reject) => {
    const request = store.delete(id);
    request.onsuccess = () => resolve();
    request.onerror = () => {
      console.error('Failed to delete file from IndexedDB:', request.error);
      reject(new Error('Failed to delete file.'));
    };
  });
};

export const deleteFiles = async (ids: string[]): Promise<void> => {
    if (ids.length === 0) return Promise.resolve();
    
    const db = await openDb();
    const transaction = db.transaction(STORE_NAME, 'readwrite');
    const store = transaction.objectStore(STORE_NAME);

    return new Promise((resolve, reject) => {
        const promises = ids.map(id => {
            return new Promise<void>((res, rej) => {
                const request = store.delete(id);
                request.onsuccess = () => res();
                request.onerror = () => rej(request.error);
            });
        });
        
        Promise.all(promises)
            .then(() => resolve())
            .catch(error => {
                console.error('Failed to delete multiple files from IndexedDB:', error);
                reject(new Error('Failed to delete files.'));
            });
    });
};